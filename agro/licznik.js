"use strict";
// Anonimowy licznik (bez cookies, bez identyfikatorów, bez danych z aplikacji).
// Wysyła tylko nazwę zdarzenia, np. "agro_open". Działa wyłącznie na trasalive.pl; offline i błędy – po cichu nic.
(() => {
  const APP = "agro";
  const URL_ = "https://kwllgomituekhxgregkp.supabase.co/rest/v1/rpc/track";
  const KEY = "sb_publishable_AI8VcsoADUqcv8OKP9UMqw_dTAIcZrp";
  const track = (kind) => {
    if (location.hostname !== "trasalive.pl") return; // podgląd lokalny się nie liczy
    try {
      fetch(URL_, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", apikey: KEY }, body: JSON.stringify({ p_kind: APP + "_" + kind }) }).catch(() => {});
    } catch {}
  };
  try {
    if (!sessionStorage.getItem("pau-licznik-" + APP)) {
      sessionStorage.setItem("pau-licznik-" + APP, "1");
      track("open");
      if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) track("app");
    }
  } catch {}
  addEventListener("appinstalled", () => track("install"));
})();
