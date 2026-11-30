// Menyusun worker/catalog.json dari folder content/ (dijalankan otomatis sebelum build).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...parts) => JSON.parse(fs.readFileSync(path.join(root, "content", ...parts), "utf8"));

const stages = read("stages.json");
const modules = fs.readdirSync(path.join(root, "content", "modules"))
  .filter((name) => /^m\d+\.json$/.test(name))
  .sort()
  .map((name) => {
    const def = read("modules", name);
    const stage = stages.find((item) => item.modules?.includes(def.id));
    return { id: def.id, title: def.title, phase: stage?.phase || "A", totalActivities: Array.isArray(def.activities) ? def.activities.length : 0 };
  });
const skills = read("skills.json").map(({ id, name, group }) => ({ id, name, group }));

fs.writeFileSync(path.join(root, "worker", "catalog.json"), `${JSON.stringify({ modules, skills }, null, 2)}\n`);
console.log(`Katalog Worker: ${modules.length} modul, ${skills.length} kompetensi.`);
