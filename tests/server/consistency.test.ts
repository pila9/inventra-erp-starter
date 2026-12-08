// Guards the two places where the project has to keep copies in sync by hand.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { accessModules, roleDefaults } from "../../server/src/constants/access.js";
// @ts-expect-error -- plain JavaScript module from the frontend, no type declarations
import { defaultRolePermissions, userModules } from "../../src/constants/access.js";

test("frontend and API agree on modules and role defaults", () => {
  assert.deepEqual(
    userModules.map((module: { key: string }) => module.key),
    [...accessModules],
  );
  assert.deepEqual(defaultRolePermissions, roleDefaults);
});

test("SQLite and PostgreSQL schemas define the same models", () => {
  const models = (file: string) => {
    const schema = readFileSync(new URL(`../../prisma/${file}`, import.meta.url), "utf8");
    return schema
      .slice(schema.indexOf("model "))
      .replace(/[ \t]+/g, " ")
      .trim();
  };
  assert.equal(models("schema.postgresql.prisma"), models("schema.prisma"));
});
