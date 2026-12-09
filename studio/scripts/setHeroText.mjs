// Sets the simplified homepage hero text in both languages:
//   EN: "Build things people love to" + rotating script words
//       "use, explore, trust, experience"
//   PL: "Tworzę rzeczy, które ludzie" + "pokochają, odkryją, docenią, polecą"
// You can change the wording any time in the Studio: Home page → Hero.
//
// Run from inside studio/:
//   npx sanity exec scripts/setHeroText.mjs --with-user-token
import sanityCli from "sanity/cli";
const { getCliClient } = sanityCli;
const client = getCliClient({ apiVersion: "2024-01-01" });

const set = {
  "heroTitle.en": "Build things people love to",
  "heroSubtitle.en": "use, explore, trust, experience",
  "heroTitle.pl": "Tworzę rzeczy, które ludzie",
  "heroSubtitle.pl": "pokochają, odkryją, docenią, polecą",
};
for (const id of ["siteSettings", "drafts.siteSettings"]) {
  const exists = await client.fetch(`defined(*[_id == $id][0]._id)`, { id });
  if (!exists) continue;
  await client.patch(id).set(set).commit();
  console.log(`${id}: hero text updated`);
}
console.log("Done.");
