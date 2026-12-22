import { readFileSync } from "node:fs";
import { Client } from "pg";
import { SCHEMA } from "../lib/schema";
import { toListing, type SeedRow } from "../lib/seed";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. On Vercel, connect a Postgres database to the project, then redeploy.");
  }
  const rows = JSON.parse(readFileSync("data/properties.json", "utf8")) as SeedRow[];
  const client = new Client({ connectionString });
  await client.connect();
  try {
    await client.query("begin");
    // Two deploys can run at once. The lock makes the second one wait.
    await client.query("select pg_advisory_xact_lock(727001)");
    await client.query(SCHEMA);
    for (const l of rows.map(toListing)) {
      await client.query(
        `insert into listings (id, address, city, state, zip, property_type, beds, baths, sqft, year_built,
           list_price, arv, repairs, rent, days_listed, status, source)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
         on conflict (id) do nothing`,
        [l.id, l.address, l.city, l.state, l.zip, l.propertyType, l.beds, l.baths, l.sqft, l.yearBuilt,
          l.listPrice, l.arv, l.repairs, l.rent, l.daysListed, l.status, l.source],
      );
    }
    await client.query("commit");
    console.log(`Database ready with ${rows.length} seed listings.`);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
