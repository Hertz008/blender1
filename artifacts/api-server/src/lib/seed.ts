import { db, usersTable, serversTable, activityTable } from "@workspace/db";
import { count } from "@workspace/db";
import { hashPassword } from "./auth";
import { logger } from "./logger";

export async function runSeed(): Promise<void> {
  const [{ value: userCount }] = await db
    .select({ value: count() })
    .from(usersTable);

  if (userCount === 0) {
    const adminHash = await hashPassword("admin1234");
    const operatorHash = await hashPassword("operator1234");
    const viewerHash = await hashPassword("viewer1234");

    const [admin] = await db
      .insert(usersTable)
      .values([
        {
          email: "admin@demo.com",
          name: "Demo Admin",
          passwordHash: adminHash,
          role: "admin",
        },
        {
          email: "operator@demo.com",
          name: "Sam Operator",
          passwordHash: operatorHash,
          role: "operator",
        },
        {
          email: "viewer@demo.com",
          name: "Riley Viewer",
          passwordHash: viewerHash,
          role: "viewer",
        },
      ])
      .returning();

    if (admin) {
      await db.insert(activityTable).values({
        userId: admin.id,
        type: "login",
        message: "Demo workspace initialised",
      });
    }
    logger.info("Seeded demo users");
  }

  const [{ value: serverCount }] = await db
    .select({ value: count() })
    .from(serversTable);

  if (serverCount === 0) {
    await db.insert(serversTable).values([
      {
        name: "Production Web",
        hostname: "web-01.prod.internal",
        region: "us-east-1",
        shell: "bash",
        status: "online",
        tags: ["production", "web", "critical"],
      },
      {
        name: "Staging API",
        hostname: "api-stg.internal",
        region: "us-west-2",
        shell: "bash",
        status: "online",
        tags: ["staging", "api"],
      },
      {
        name: "Edge Worker EU",
        hostname: "edge-eu-01.internal",
        region: "eu-central-1",
        shell: "sh",
        status: "degraded",
        tags: ["edge", "europe"],
      },
    ]);
    logger.info("Seeded demo servers");
  }
}
