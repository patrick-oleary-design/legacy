-- What the server knows. Everything called `sealed`, `grant_`, `card`, `escrow`, `wraps` or `about`
-- is locked before it gets here, and the keys never do (docs/PRIVACY.md).
CREATE TABLE legacies (
  id TEXT PRIMARY KEY,
  person TEXT NOT NULL,           -- who it's about: sealed
  rev INTEGER NOT NULL DEFAULT 1,
  bytes INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL
);
CREATE TABLE passes (
  id TEXT PRIMARY KEY,
  legacy_id TEXT NOT NULL,
  auth TEXT NOT NULL UNIQUE,      -- a hash of a hash of the link's secret
  role TEXT NOT NULL,             -- keeper | teller | reader
  sort TEXT NOT NULL,             -- link (can be shared) | person (one person's own)
  circles TEXT NOT NULL,          -- JSON list of circle ids (never their names)
  grant_ TEXT NOT NULL,           -- the keys this pass opens, sealed with the link's secret
  card TEXT NOT NULL,             -- who it's for: sealed for keepers
  escrow TEXT NOT NULL,           -- so that a keeper can change what it opens: sealed for keepers
  about TEXT,                     -- a question that goes with the link: sealed with the link's secret
  parent TEXT,
  created INTEGER NOT NULL,
  seen INTEGER
);
CREATE INDEX passes_legacy ON passes (legacy_id);
CREATE TABLE items (
  id TEXT PRIMARY KEY,
  legacy_id TEXT NOT NULL,
  pass_id TEXT NOT NULL,          -- whose it is
  sort TEXT NOT NULL,             -- memory | question
  circles TEXT NOT NULL,          -- JSON list of circle ids, or [] for nobody but them
  wraps TEXT NOT NULL,            -- its own key, sealed once for each circle
  sealed TEXT NOT NULL,           -- the memory
  blobs TEXT NOT NULL,            -- JSON list of blob ids
  created INTEGER NOT NULL,
  changed INTEGER NOT NULL
);
CREATE INDEX items_legacy ON items (legacy_id);
CREATE TABLE blobs (
  id TEXT PRIMARY KEY,
  legacy_id TEXT NOT NULL,
  pass_id TEXT NOT NULL,
  item_id TEXT,                   -- an item's id, 'person' for the portrait, or nothing yet
  parts INTEGER NOT NULL,
  bytes INTEGER NOT NULL,
  created INTEGER NOT NULL
);
CREATE INDEX blobs_legacy ON blobs (legacy_id);
CREATE INDEX blobs_item ON blobs (item_id);
