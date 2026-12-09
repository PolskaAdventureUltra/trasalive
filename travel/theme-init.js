"use strict";
// Motyw ustawiany przed narysowaniem strony (bez mignięcia jasnego tła).
document.documentElement.dataset.theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
