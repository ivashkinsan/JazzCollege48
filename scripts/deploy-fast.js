// scripts/deploy-fast.js
//
// Инкрементальный деплой: заливает только новое и изменённое, удаляет то, что
// удалено локально. Полный `npm run deploy` каждый раз стирает сервер и гонит
// все ~177 МБ (из них 165 МБ — фото, которые и так уже лежат на хостинге).
//
// Как это работает
//   1. Локально считаются все файлы dist/ и их sha256.
//   2. Состояние (что уже залито) хранится в .deploy-state.json в корне проекта:
//      путь → { size, mtimeMs, hash }. Файл в .gitignore.
//   3. Файл не заливается, если хеш совпал с состоянием. Хеш не считается заново,
//      если совпали размер и mtime — это быстрый путь для неизменённых файлов.
//      Важно: оптимизатор картинок перезаписывает файлы на каждой сборке (mtime
//      новый, содержимое то же) — поэтому сравнивать по дате нельзя, только по хешу.
//   4. Удаление: удаляются файлы, которые есть в состоянии, но исчезли локально.
//      То, что залито не этим скриптом (например руками через панель), не трогается —
//      только показывается в отчёте. Полное зеркало — флаг --mirror.
//
// Запуск
//   npm run deploy:fast                  инкрементально (залить новое, стереть удалённое)
//   npm run deploy:status                то же, но ничего не меняет (dry-run)
//   node scripts/deploy-fast.js --dry-run
//   node scripts/deploy-fast.js --no-delete        не удалять ничего на сервере
//   node scripts/deploy-fast.js --mirror           удалять и чужие файлы (полное зеркало)
//   node scripts/deploy-fast.js --force            залить всё заново, игнорируя состояние
//   node scripts/deploy-fast.js --skip=media,foto не трогать эти каталоги
//   node scripts/deploy-fast.js --ignore=*.md      не заливать/не считать такие файлы
//
// Первый запуск: состояния ещё нет, поэтому скрипт один раз получает список файлов
// с сервера и пропускает те, что уже там (сверка по имени и размеру). Дальше — по хешам.

import * as ftp from "basic-ftp";
import { config } from "dotenv";
import { createHash } from "crypto";
import { createReadStream } from "fs";
import { readdir, stat, readFile, writeFile, unlink } from "fs/promises";
import path from "path";

config();

const { FTP_HOST, FTP_USER, FTP_PASSWORD, FTP_REMOTE_PATH } = process.env;
const LOCAL_DIR = path.resolve(process.cwd(), "dist");
const STATE_FILE = path.resolve(process.cwd(), ".deploy-state.json");
const CONCURRENCY_NOTE = "последовательно (FTP не любит параллельные передачи)";

// --- Аргументы ---------------------------------------------------------------
const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const opt = (name, def = "") => {
    const hit = argv.find((a) => a.startsWith(`--${name}=`));
    return hit ? hit.slice(name.length + 3) : def;
};
const list = (name) =>
    opt(name)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

const OPTIONS = {
    dryRun: flag("dry-run"),
    noDelete: flag("no-delete"),
    mirror: flag("mirror"),
    force: flag("force"),
    skip: list("skip"),
    ignore: list("ignore"),
};

// --- Утилиты -----------------------------------------------------------------
const mb = (bytes) => (bytes / 1048576).toFixed(1) + " МБ";
const posix = (p) => p.split(path.sep).join("/");

function toRegExp(pattern) {
    return new RegExp("^" + pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", "i");
}
const ignoreRes = OPTIONS.ignore.map(toRegExp);
const isIgnored = (rel) => ignoreRes.some((re) => re.test(rel) || re.test(path.posix.basename(rel)));
const isSkipped = (rel) => OPTIONS.skip.some((s) => rel === s || rel.startsWith(s.replace(/\/$/, "") + "/"));

// Сервер иногда отдаёт UTF-8 имена как latin1 («ÐÐ¶Ð°Ð·» вместо «Джаз»).
// Добавляем восстановленный вариант как второй ключ — иначе такие файлы
// считались бы отсутствующими и заливались заново на каждом первом запуске.
function mojibakeFix(name) {
    try {
        const fixed = Buffer.from(name, "latin1").toString("utf8");
        return fixed.includes("\uFFFD") || fixed === name ? null : fixed;
    } catch {
        return null;
    }
}

async function sha256(file) {
    return new Promise((resolve, reject) => {
        const h = createHash("sha256");
        createReadStream(file)
            .on("data", (d) => h.update(d))
            .on("end", () => resolve(h.digest("hex")))
            .on("error", reject);
    });
}

async function walkLocal(dir, rel = "") {
    const out = [];
    for (const entry of await readdir(dir, { withFileTypes: true })) {
        const abs = path.join(dir, entry.name);
        const r = rel ? `${rel}/${entry.name}` : entry.name;
        if (entry.isDirectory()) out.push(...(await walkLocal(abs, r)));
        else if (entry.isFile()) {
            const st = await stat(abs);
            out.push({ rel: r, abs, size: st.size, mtimeMs: Math.floor(st.mtimeMs) });
        }
    }
    return out;
}

/** Рекурсивный список файлов на сервере: rel-путь → { size, alias }. */
async function remoteIndex(client, root) {
    const files = new Map();
    async function rec(absDir, rel) {
        let entries;
        try {
            entries = await client.list(absDir);
        } catch {
            return;
        }
        for (const e of entries) {
            const r = rel ? `${rel}/${e.name}` : e.name;
            if (e.isDirectory) {
                await rec(`${absDir}/${e.name}`, r);
            } else if (e.isFile) {
                files.set(r, { size: e.size, alias: false });
                const fixed = mojibakeFix(r);
                // Восстановленное имя — только псевдоним для сверки, на сервере его нет:
                // в отчёте о «чужих» файлах и при --mirror его учитывать нельзя.
                if (fixed && !files.has(fixed)) files.set(fixed, { size: e.size, alias: true });
            }
        }
    }
    await rec(root, "");
    return files;
}

async function loadState() {
    try {
        const state = JSON.parse(await readFile(STATE_FILE, "utf8"));
        if (state.remotePath !== FTP_REMOTE_PATH) {
            console.log(`⚠️  Состояние от другого каталога (${state.remotePath}) — игнорирую.`);
            return { remotePath: FTP_REMOTE_PATH, files: {} };
        }
        return state;
    } catch {
        return { remotePath: FTP_REMOTE_PATH, files: {} };
    }
}

// --- Основной сценарий -------------------------------------------------------
async function main() {
    if (!FTP_HOST || !FTP_USER || !FTP_PASSWORD || !FTP_REMOTE_PATH) {
        console.error("❌ Не все переменные FTP_* заданы в .env");
        process.exit(1);
    }

    console.log("📦 Сканирую dist/...");
    const all = await walkLocal(LOCAL_DIR);
    const local = all.filter((f) => !isIgnored(f.rel) && !isSkipped(f.rel));
    const localBytes = local.reduce((s, f) => s + f.size, 0);
    const localSet = new Set(local.map((f) => f.rel));
    console.log(
        `   ${local.length} файлов, ${mb(localBytes)}` +
            (all.length !== local.length ? ` (исключено ${all.length - local.length} по --skip/--ignore)` : "") +
            `\n   передачи ${CONCURRENCY_NOTE}`,
    );

    const state = await loadState();
    const stateCount = Object.keys(state.files).length;
    console.log(stateCount ? `📋 Состояние: ${stateCount} файлов уже залито ранее` : "📋 Состояния нет — первый запуск, сверюсь со списком файлов на сервере");

    const client = new ftp.Client();
    client.ftp.verbose = false;
    client.ftp.socketTimeout = 120000;

    try {
        console.log(`🔌 Подключение к ${FTP_HOST}...`);
        await client.access({ host: FTP_HOST, user: FTP_USER, password: FTP_PASSWORD, port: 21, secure: false });

        let remote = null;
        if (!stateCount && !OPTIONS.force) {
            process.stdout.write("🔍 Получаю список файлов на сервере...");
            const t0 = Date.now();
            remote = await remoteIndex(client, FTP_REMOTE_PATH);
            console.log(` ${remote.size} записей за ${((Date.now() - t0) / 1000).toFixed(1)} с`);
        }

        // --- План ------------------------------------------------------------
        const toUpload = [];
        const newState = { remotePath: FTP_REMOTE_PATH, savedAt: null, files: {} };
        let skipped = 0;
        let skippedBytes = 0;
        let adopted = 0;

        for (const f of local) {
            const prev = OPTIONS.force ? null : state.files[f.rel];
            const entry = { size: f.size, mtimeMs: f.mtimeMs, hash: null };

            if (prev && prev.size === f.size && prev.mtimeMs === f.mtimeMs) {
                // Быстрый путь: файл не менялся с прошлой заливки
                entry.hash = prev.hash;
                newState.files[f.rel] = entry;
                skipped++;
                skippedBytes += f.size;
                continue;
            }

            if (prev) {
                entry.hash = await sha256(f.abs);
                if (entry.hash === prev.hash) {
                    newState.files[f.rel] = entry; // содержимое то же, дата другая (оптимизатор картинок)
                    skipped++;
                    skippedBytes += f.size;
                    continue;
                }
                toUpload.push(f);
                newState.files[f.rel] = entry;
                continue;
            }

            // Нет в состоянии: на первом запуске верим серверу, если имя и размер совпали
            if (remote && remote.has(f.rel) && remote.get(f.rel).size === f.size) {
                entry.hash = await sha256(f.abs);
                newState.files[f.rel] = entry;
                adopted++;
                skipped++;
                skippedBytes += f.size;
                continue;
            }

            toUpload.push(f);
            newState.files[f.rel] = entry;
        }

        // --- Что удалить ------------------------------------------------------
        const toDelete = [];
        for (const rel of Object.keys(state.files)) {
            if (localSet.has(rel) || isIgnored(rel) || isSkipped(rel)) continue;
            toDelete.push(rel);
        }
        const unknownRemote = [];
        if (remote) {
            for (const [rel, info] of remote) {
                if (info.alias) continue;
                if (!localSet.has(rel) && !isIgnored(rel) && !isSkipped(rel) && !state.files[rel]) unknownRemote.push(rel);
            }
        }
        const mirrorDelete = OPTIONS.mirror ? unknownRemote : [];

        // --- Отчёт ------------------------------------------------------------
        const uploadBytes = toUpload.reduce((s, f) => s + f.size, 0);
        console.log("\n──────────────────────────────────────────────");
        console.log(`Пропускаю (уже на сервере): ${skipped} файлов, ${mb(skippedBytes)}${adopted ? ` (из них принято по сверке с сервером: ${adopted})` : ""}`);
        console.log(`К заливке:                  ${toUpload.length} файлов, ${mb(uploadBytes)}`);
        for (const f of toUpload.slice(0, 25)) console.log(`   + ${f.rel}  ${(f.size / 1024).toFixed(0)} КБ`);
        if (toUpload.length > 25) console.log(`   ... и ещё ${toUpload.length - 25}`);
        console.log(
            `К удалению:                 ${OPTIONS.noDelete ? 0 : toDelete.length + mirrorDelete.length} файлов` +
                (OPTIONS.noDelete ? " (--no-delete)" : ""),
        );
        for (const rel of [...toDelete, ...mirrorDelete].slice(0, 25)) console.log(`   - ${rel}`);
        if (toDelete.length + mirrorDelete.length > 25) console.log(`   ... и ещё ${toDelete.length + mirrorDelete.length - 25}`);
        if (unknownRemote.length && !OPTIONS.mirror) {
            console.log(`ℹ️  На сервере есть ${unknownRemote.length} файлов, которых нет локально и нет в истории заливок — не трогаю (--mirror удалит):`);
            for (const rel of unknownRemote.slice(0, 25)) console.log(`   ? ${rel}`);
            if (unknownRemote.length > 25) console.log(`   ... и ещё ${unknownRemote.length - 25}`);
            console.log("   Это обычно старые бандлы от прошлых сборок. Убрать: node scripts/deploy-fast.js --mirror");
        }
        console.log("──────────────────────────────────────────────");

        if (OPTIONS.dryRun) {
            console.log("🧪 --dry-run: ничего не меняю.");
            return;
        }

        // --- Заливка ----------------------------------------------------------
        if (toUpload.length) {
            console.log("\n⬆️  Заливаю...");
            const started = Date.now();
            let done = 0;
            let sent = 0;
            for (const f of toUpload) {
                const remoteAbs = `${FTP_REMOTE_PATH.replace(/\/$/, "")}/${f.rel}`;
                const remoteDir = path.posix.dirname(remoteAbs);
                let lastError = null;
                for (let attempt = 1; attempt <= 3; attempt++) {
                    try {
                        await client.ensureDir(remoteDir);
                        await client.uploadFrom(f.abs, remoteAbs);
                        lastError = null;
                        break;
                    } catch (err) {
                        lastError = err;
                        console.log(`   ⚠️  ${f.rel}: попытка ${attempt} не удалась (${err.message})`);
                        await new Promise((r) => setTimeout(r, 1500 * attempt));
                    }
                }
                if (lastError) throw new Error(`не удалось залить ${f.rel}: ${lastError.message}`);
                done++;
                sent += f.size;
                if (done % 10 === 0 || done === toUpload.length) {
                    const speed = sent / 1024 / ((Date.now() - started) / 1000);
                    process.stdout.write(`\r   ${done}/${toUpload.length} файлов, ${mb(sent)} (${speed.toFixed(0)} КБ/с)      `);
                }
            }
            process.stdout.write("\n");
        }

        // --- Удаление ---------------------------------------------------------
        const toRemove = OPTIONS.noDelete ? [] : [...toDelete, ...mirrorDelete];
        if (toRemove.length) {
            console.log("\n🗑  Удаляю...");
            const dirs = new Set();
            for (const rel of toRemove) {
                const remoteAbs = `${FTP_REMOTE_PATH.replace(/\/$/, "")}/${rel}`;
                try {
                    await client.remove(remoteAbs);
                    console.log(`   - ${rel}`);
                    dirs.add(path.posix.dirname(remoteAbs));
                } catch (err) {
                    console.log(`   ⚠️  ${rel}: не удалилось (${err.message})`);
                }
            }
            // Пустые каталоги после удаления файлов
            for (const dir of [...dirs].sort((a, b) => b.length - a.length)) {
                try {
                    await client.removeDir(dir);
                    console.log(`   - каталог ${dir}`);
                } catch {
                    /* не пустой — и хорошо */
                }
            }
        }

        // --- Состояние --------------------------------------------------------
        newState.savedAt = new Date().toISOString();
        await writeFile(STATE_FILE, JSON.stringify(newState, null, 2));
        console.log(`\n💾 Состояние сохранено: .deploy-state.json (${local.length} файлов)`);
        console.log("✅ Инкрементальный деплой завершён.");
    } finally {
        client.close();
    }
}

main().catch((err) => {
    console.error("\n❌ Ошибка:", err.message);
    process.exit(1);
});
