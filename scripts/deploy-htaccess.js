// scripts/deploy-htaccess.js
//
// Быстрый хотфикс: заливает на хостинг ТОЛЬКО public/.htaccess.
// Нужен, когда сломан роутинг (редирект-цикл, 404, кэш) и ждать полный
// `npm run deploy` (~650 МБ, много минут) нельзя — 4 КБ заливаются за секунды.
//
// Запуск: npm run deploy:htaccess
//
// Полный деплой по-прежнему `npm run deploy` (сборка + весь dist).

import * as ftp from "basic-ftp";
import { config } from "dotenv";
import { resolve } from "path";
import { existsSync } from "fs";

config();

const { FTP_HOST, FTP_USER, FTP_PASSWORD, FTP_REMOTE_PATH } = process.env;

if (!FTP_HOST || !FTP_USER || !FTP_PASSWORD || !FTP_REMOTE_PATH) {
    console.error("❌ Ошибка: не все переменные FTP_* определены в .env");
    process.exit(1);
}

const localFile = resolve(process.cwd(), "public/.htaccess");
if (!existsSync(localFile)) {
    console.error(`❌ Не найден ${localFile}`);
    process.exit(1);
}

async function deployHtaccess() {
    const client = new ftp.Client();
    client.ftp.verbose = true;
    try {
        console.log(`🔌 Подключение к ${FTP_HOST}...`);
        await client.access({ host: FTP_HOST, user: FTP_USER, password: FTP_PASSWORD, port: 21, secure: false });

        console.log(`📂 Переход в ${FTP_REMOTE_PATH}...`);
        await client.ensureDir(FTP_REMOTE_PATH);

        console.log("⬆️  Загрузка .htaccess...");
        await client.uploadFrom(localFile, ".htaccess");

        console.log("✅ .htaccess обновлён. Проверьте: npm run verify:live");
    } catch (err) {
        console.error("❌ Ошибка загрузки .htaccess:", err);
        process.exit(1);
    } finally {
        client.close();
    }
}

deployHtaccess();
