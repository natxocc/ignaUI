import { addLang } from "../lang/index.ts";

/** Office strings live with the component; importing Office registers them. */
export const officeLang = {
  en: {
    "ig.office.app": "Office documents",
    "ig.office.saveError": "Could not save “{name}”",
    "ig.office.openError": "Could not open “{name}”",
  },
  es: {
    "ig.office.app": "Documentos de Office",
    "ig.office.saveError": "No se pudo guardar «{name}»",
    "ig.office.openError": "No se pudo abrir «{name}»",
  },
};

addLang(officeLang);