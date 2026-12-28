CREATE EXTENSION IF NOT EXISTS postgis;
CREATE TABLE IF NOT EXISTS areas (
 id int PRIMARY KEY,
 centre geography(Point,4326) NOT NULL,
 bank_point geography(Point,4326) NOT NULL
);
INSERT INTO areas
SELECT id,ST_SetSRID(ST_MakePoint(x,y),4326),ST_SetSRID(ST_MakePoint(x-.006,y+.009),4326)
FROM (VALUES (0,88.417,22.5867),(1,88.469,22.578),(2,88.365,22.526),
 (3,88.352,22.554),(4,88.313,22.59),(5,88.430,22.642)) AS coords(id,x,y)
ON CONFLICT DO NOTHING;
CREATE INDEX IF NOT EXISTS bank_geo ON areas USING gist(bank_point);
CREATE INDEX IF NOT EXISTS area_geo ON areas USING gist(centre);

ALTER TABLE requests ADD COLUMN IF NOT EXISTS radius int NOT NULL DEFAULT 25 CHECK(radius IN (5,10,25,50));
-- Existing records retain their prior lifecycle. Only new requests receive a deadline.
ALTER TABLE requests ADD COLUMN IF NOT EXISTS expires timestamptz;
ALTER TABLE requests DROP CONSTRAINT IF EXISTS requests_status_check;
ALTER TABLE requests ADD CONSTRAINT requests_status_check CHECK(status IN
 ('Pending','Reserved','Accepted','Cancelled','Closed','Expired'));
CREATE INDEX IF NOT EXISTS due_requests ON requests(expires) WHERE status IN ('Pending','Reserved');
CREATE TABLE IF NOT EXISTS notices (
 id bigserial PRIMARY KEY, recipient int NOT NULL REFERENCES accounts,
 request_id int NOT NULL REFERENCES requests, kind text NOT NULL,
 message text NOT NULL, created timestamptz NOT NULL DEFAULT now(),
 seen boolean NOT NULL DEFAULT false,
 UNIQUE(recipient,request_id,kind)
);
CREATE OR REPLACE VIEW nearby_matches AS
SELECT r.id AS rid,p.account_id AS uid,ST_Distance(origin.centre,d.centre)/1000 AS km
FROM requests r JOIN profiles p ON p.blood=r.blood AND p.available
JOIN areas origin ON origin.id=r.area JOIN areas d ON d.id=p.area
WHERE r.status='Pending' AND (r.expires IS NULL OR r.expires>now())
AND ST_DWithin(origin.centre,d.centre,r.radius*1000);

-- Existing V4 profiles receive a neutral recency starting at import.
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS updated timestamptz NOT NULL DEFAULT now();
CREATE INDEX IF NOT EXISTS notices_lookup ON notices(recipient,kind,request_id);

ALTER TABLE accounts ADD COLUMN IF NOT EXISTS recovery_hash text;
CREATE TABLE IF NOT EXISTS devices (
 token text PRIMARY KEY, uid int NOT NULL REFERENCES accounts,
 started timestamptz NOT NULL DEFAULT now(), until_time timestamptz NOT NULL DEFAULT now()+interval '1 hour'
);
CREATE INDEX IF NOT EXISTS device_user ON devices(uid);
