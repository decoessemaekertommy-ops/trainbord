// Writes the question database as plain JSON, for other systems: node scripts/export-faq.mjs [nl|en|fr] > faq.json
import { faqList } from '../packages/core/src/faq.ts';
console.log(JSON.stringify(faqList(process.argv[2] ?? 'nl'), null, 2));
