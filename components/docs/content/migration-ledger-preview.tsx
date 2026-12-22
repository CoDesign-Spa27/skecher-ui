"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { type Migration, MigrationLedger } from "@/components/ui-components/migration-ledger";

const migrations: Migration[] = [
  {
    id: "0008_create_users.sql",
    up: "CREATE TABLE users (id uuid PRIMARY KEY, name text NOT NULL);",
    down: "DROP TABLE users;",
    duration: 1100,
  },
  {
    id: "0009_add_email_to_users.sql",
    up: "ALTER TABLE users ADD COLUMN email text UNIQUE;",
    down: "ALTER TABLE users DROP COLUMN email;",
    duration: 1200,
  },
  {
    id: "0010_backfill_user_slugs.sql",
    up: "UPDATE users SET slug = lower(name) WHERE slug IS NULL;",
    down: "UPDATE users SET slug = NULL;",
    rows: 12480,
    duration: 2600,
  },
  {
    id: "0011_create_orders.sql",
    up: "CREATE TABLE orders (id uuid PRIMARY KEY, user_id uuid REFERENCES users);",
    down: "DROP TABLE orders;",
    duration: 1300,
  },
  {
    id: "0012_index_orders_user_id.sql",
    up: "CREATE INDEX CONCURRENTLY orders_user_idx ON orders (user_id);",
    down: "DROP INDEX orders_user_idx;",
    rows: 48210,
    duration: 2200,
  },
];

const START = 2;

export function MigrationLedgerPreview() {
  const [target, setTarget] = useState(START);
  const [applied, setApplied] = useState(START);
  const [fail, setFail] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setTarget(migrations.length), 700);
    return () => window.clearTimeout(timer);
  }, []);

  const busy = applied !== target;

  return (
    <div className="relative flex min-h-[720px] w-full items-center justify-center px-4 py-10">
      <MigrationLedger
        error={`ERROR: relation "orders" already exists`}
        failAt={fail ? "0011_create_orders.sql" : undefined}
        initialApplied={START}
        migrations={migrations}
        onSettle={setApplied}
        target={target}
      />

      <div className="absolute top-3 right-3 flex flex-col items-stretch gap-1.5 rounded-xl border border-border bg-background/80 p-2 backdrop-blur">
        <Button onClick={() => setTarget(migrations.length)} size="sm" variant="outline">
          Migrate
        </Button>
        <Button
          disabled={target === 0}
          onClick={() => setTarget((value) => Math.max(0, (busy ? value : applied) - 1))}
          size="sm"
          variant="outline"
        >
          Rollback 1
        </Button>
        <Button onClick={() => setTarget(0)} size="sm" variant="outline">
          Rollback all
        </Button>
        <Label className="mt-1 flex items-center gap-2 px-1 text-muted-foreground text-xs">
          <Switch checked={fail} onCheckedChange={setFail} />
          Fail on 0011
        </Label>
      </div>
    </div>
  );
}
