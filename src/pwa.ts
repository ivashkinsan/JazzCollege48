// src/pwa.ts
//
// Регистрация service worker'а.
//
// Зачем свой файл, а не сгенерированный registerSW.js:
//  1) updateViaCache: 'none' — хостинг отдаёт /sw.js через nginx с Cache-Control
//     max-age=3888000 (~45 дней), правила из .htaccess до .js не доходят. Явный
//     запрет HTTP-кэша для скрипта SW — страховка от «вечно старого» воркера.
//  2) Перезагрузка страницы, когда новый SW реально встал. С autoUpdate
//     (skipWaiting + clientsClaim) новый воркер активируется сразу, но открытая
//     страница продолжает работать на старых JS/HTML — пользователь видит прошлую
//     версию до ручного F5. Именно так правка «Игнаткин → Стульнев» не доезжала
//     до браузера.
export function registerServiceWorker(): void {
  if (!("serviceWorker" in navigator)) return;
  // В dev сервис-воркера нет — не шумим 404-й в консоли.
  if (!import.meta.env.PROD) return;

  const base = import.meta.env.BASE_URL;
  // Была ли страница под управлением SW до этой загрузки. Если нет — это первая
  // установка: перезагружать нечего и не нужно.
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloading = false;

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || reloading) return;
    reloading = true;
    window.location.reload();
  });

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(`${base}sw.js`, { scope: base, updateViaCache: "none" })
      .then((registration) => {
        // Раз в час и при возврате на вкладку проверяем, не вышел ли новый билд.
        registration.update().catch(() => {});
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") {
            registration.update().catch(() => {});
          }
        });
      })
      .catch((error) => {
        console.error("Не удалось зарегистрировать service worker:", error);
      });
  });
}
