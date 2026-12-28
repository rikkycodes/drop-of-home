CREATE TABLE IF NOT EXISTS accounts (
 id serial PRIMARY KEY, username text UNIQUE NOT NULL, password_hash text NOT NULL,
 role text NOT NULL CHECK(role IN ('patient','donor','hospital','admin')),
 bank int CHECK(bank BETWEEN 0 AND 5),
 CHECK ((role='hospital')=(bank IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS profiles (
 account_id int PRIMARY KEY REFERENCES accounts,
 area int NOT NULL CHECK(area BETWEEN 0 AND 5),
 blood int NOT NULL CHECK(blood BETWEEN 0 AND 7),
 available boolean NOT NULL
);
CREATE TABLE IF NOT EXISTS inventory (
 slot int PRIMARY KEY CHECK(slot BETWEEN 0 AND 47),
 units int NOT NULL CHECK(units>=0),
 held int NOT NULL DEFAULT 0 CHECK(held>=0 AND units+held<=999)
);
INSERT INTO inventory(slot, units)
SELECT i, (ARRAY[13,6,18,4,24,7,9,3])[1+i%8]+(i*13)%11-3 FROM generate_series(0,47) i
ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS requests (
 id serial PRIMARY KEY, owner int NOT NULL REFERENCES accounts,
 area int NOT NULL CHECK(area BETWEEN 0 AND 5),
 blood int NOT NULL CHECK(blood BETWEEN 0 AND 7),
 units int NOT NULL CHECK(units BETWEEN 1 AND 20),
 bank int CHECK(bank BETWEEN 0 AND 5),
 donor int REFERENCES accounts, created timestamptz DEFAULT now(),
 status text NOT NULL CHECK(status IN ('Pending','Reserved','Accepted','Cancelled','Closed'))
);
CREATE UNIQUE INDEX IF NOT EXISTS active_request ON requests(owner,area,blood)
 WHERE status IN ('Pending','Reserved','Accepted');
CREATE TABLE IF NOT EXISTS events(
 id serial PRIMARY KEY, actor int NOT NULL REFERENCES accounts,
 message text NOT NULL, time timestamptz NOT NULL DEFAULT now()
);
