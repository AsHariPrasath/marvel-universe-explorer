-- Marvel Universe Explorer — core schema.
-- Portable SQL: runs on SQLite (node:sqlite) and PostgreSQL without edits.
-- Conventions: TEXT stable ids, INTEGER 0/1 booleans, JSON stored as TEXT,
-- timestamps as TIMESTAMP DEFAULT CURRENT_TIMESTAMP. No AUTOINCREMENT/SERIAL.

CREATE TABLE continuities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  kind TEXT NOT NULL,
  description TEXT,
  designation TEXT,
  designation_note TEXT,
  color TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE sources (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  publisher TEXT,
  url TEXT,
  category TEXT NOT NULL,
  is_official INTEGER NOT NULL DEFAULT 0,
  note TEXT,
  link_status TEXT NOT NULL DEFAULT 'unchecked',
  http_status INTEGER,
  checked_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE entities (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  name TEXT NOT NULL,
  subtitle TEXT,
  summary TEXT NOT NULL,
  beginner TEXT,
  deep_dive TEXT,
  continuity_id TEXT REFERENCES continuities(id),
  fact_status TEXT NOT NULL DEFAULT 'confirmed',
  confidence TEXT NOT NULL DEFAULT 'high',
  verification_status TEXT NOT NULL DEFAULT 'editorial',
  spoiler_level INTEGER NOT NULL DEFAULT 1,
  doomsday_relevance TEXT,
  featured INTEGER NOT NULL DEFAULT 0,
  accent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_entities_type ON entities(type);
CREATE INDEX idx_entities_continuity ON entities(continuity_id);
CREATE INDEX idx_entities_name ON entities(name);

CREATE TABLE continuity_entities (
  continuity_id TEXT NOT NULL REFERENCES continuities(id),
  entity_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  PRIMARY KEY (continuity_id, entity_id)
);

CREATE TABLE aliases (
  entity_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  alias TEXT NOT NULL,
  PRIMARY KEY (entity_id, alias)
);
CREATE INDEX idx_aliases_alias ON aliases(alias);

CREATE TABLE entity_sources (
  entity_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  source_id TEXT NOT NULL REFERENCES sources(id),
  claim TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (entity_id, source_id, claim)
);

CREATE TABLE media_assets (
  id TEXT PRIMARY KEY,
  entity_id TEXT REFERENCES entities(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  url TEXT,
  local_path TEXT,
  source_id TEXT REFERENCES sources(id),
  attribution TEXT,
  license_note TEXT,
  alt TEXT NOT NULL,
  is_illustration INTEGER NOT NULL DEFAULT 0,
  is_primary INTEGER NOT NULL DEFAULT 0,
  link_status TEXT NOT NULL DEFAULT 'unchecked',
  verified_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_media_entity ON media_assets(entity_id);

-- ---------- Productions ----------
CREATE TABLE productions (
  entity_id TEXT PRIMARY KEY REFERENCES entities(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  release_date TEXT,
  end_date TEXT,
  release_status TEXT NOT NULL DEFAULT 'released',
  runtime_min INTEGER,
  director TEXT,
  studio TEXT,
  platform TEXT,
  phase TEXT,
  saga TEXT,
  story_period TEXT,
  story_year INTEGER,
  chrono_order REAL,
  season_count INTEGER
);
CREATE INDEX idx_productions_release ON productions(release_date);

CREATE TABLE seasons (
  id TEXT PRIMARY KEY,
  series_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  number INTEGER NOT NULL,
  release_date TEXT,
  summary TEXT,
  UNIQUE (series_id, number)
);

CREATE TABLE episodes (
  entity_id TEXT PRIMARY KEY REFERENCES entities(id) ON DELETE CASCADE,
  season_id TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  number INTEGER NOT NULL,
  release_date TEXT,
  story_period TEXT,
  UNIQUE (season_id, number)
);

-- ---------- Characters ----------
CREATE TABLE characters (
  entity_id TEXT PRIMARY KEY REFERENCES entities(id) ON DELETE CASCADE,
  real_name TEXT,
  actor TEXT,
  species_id TEXT REFERENCES entities(id),
  birth TEXT,
  birthplace TEXT,
  origin TEXT,
  first_appearance_id TEXT REFERENCES entities(id),
  last_appearance_id TEXT REFERENCES entities(id),
  status TEXT,
  status_note TEXT,
  variant_of_id TEXT REFERENCES entities(id)
);

CREATE TABLE appearances (
  id TEXT PRIMARY KEY,
  character_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  production_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  actor TEXT,
  appearance_type TEXT NOT NULL DEFAULT 'main',
  role_summary TEXT,
  doing TEXT,
  changes TEXT,
  story_period TEXT,
  is_flashback INTEGER NOT NULL DEFAULT 0,
  is_variant INTEGER NOT NULL DEFAULT 0,
  confidence TEXT NOT NULL DEFAULT 'high',
  UNIQUE (character_id, production_id)
);
CREATE INDEX idx_appearances_production ON appearances(production_id);

-- ---------- Story ----------
CREATE TABLE story_chapters (
  id TEXT PRIMARY KEY,
  production_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  title TEXT NOT NULL,
  story_period TEXT,
  location_id TEXT REFERENCES entities(id),
  summary TEXT NOT NULL,
  bullets TEXT,
  why TEXT,
  previous_context TEXT,
  changes TEXT,
  next_up TEXT,
  spoiler_level INTEGER NOT NULL DEFAULT 2,
  confidence TEXT NOT NULL DEFAULT 'high',
  UNIQUE (production_id, seq)
);

CREATE TABLE chapter_entities (
  chapter_id TEXT NOT NULL REFERENCES story_chapters(id) ON DELETE CASCADE,
  entity_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'involved',
  PRIMARY KEY (chapter_id, entity_id)
);

CREATE TABLE story_connections (
  id TEXT PRIMARY KEY,
  from_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  to_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'recommended',
  note TEXT,
  confidence TEXT NOT NULL DEFAULT 'high'
);

-- ---------- Knowledge graph ----------
CREATE TABLE connections (
  id TEXT PRIMARY KEY,
  from_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  to_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  relation TEXT NOT NULL,
  label TEXT,
  continuity_id TEXT REFERENCES continuities(id),
  story_period TEXT,
  source_id TEXT REFERENCES sources(id),
  confidence TEXT NOT NULL DEFAULT 'high',
  note TEXT,
  UNIQUE (from_id, to_id, relation)
);
CREATE INDEX idx_connections_from ON connections(from_id);
CREATE INDEX idx_connections_to ON connections(to_id);

-- ---------- Domain detail tables ----------
CREATE TABLE objects (
  entity_id TEXT PRIMARY KEY REFERENCES entities(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  origin TEXT,
  creator_id TEXT REFERENCES entities(id),
  material TEXT,
  function TEXT,
  limitations TEXT,
  status TEXT,
  contains_id TEXT REFERENCES entities(id),
  form TEXT,
  color TEXT
);

CREATE TABLE ownership_history (
  id TEXT PRIMARY KEY,
  object_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  holder_id TEXT REFERENCES entities(id),
  holder_label TEXT,
  production_id TEXT REFERENCES entities(id),
  location_id TEXT REFERENCES entities(id),
  story_period TEXT,
  how TEXT NOT NULL,
  timeline_branch TEXT,
  confidence TEXT NOT NULL DEFAULT 'high',
  UNIQUE (object_id, seq)
);

CREATE TABLE technologies (
  entity_id TEXT PRIMARY KEY REFERENCES entities(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'technology',
  category TEXT NOT NULL,
  creator_id TEXT REFERENCES entities(id),
  purpose TEXT,
  how_it_works TEXT,
  capabilities TEXT,
  limitations TEXT,
  real_vs_fiction TEXT
);

CREATE TABLE powers (
  entity_id TEXT PRIMARY KEY REFERENCES entities(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  acquisition TEXT,
  limitations TEXT
);

CREATE TABLE spells (
  entity_id TEXT PRIMARY KEY REFERENCES entities(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'spell',
  purpose TEXT,
  limitations TEXT
);

CREATE TABLE species (
  entity_id TEXT PRIMARY KEY REFERENCES entities(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'species',
  homeworld_id TEXT REFERENCES entities(id),
  biology TEXT,
  culture TEXT
);

CREATE TABLE locations (
  entity_id TEXT PRIMARY KEY REFERENCES entities(id) ON DELETE CASCADE,
  location_type TEXT NOT NULL,
  parent_id TEXT REFERENCES entities(id),
  status TEXT
);

CREATE TABLE organizations (
  entity_id TEXT PRIMARY KEY REFERENCES entities(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'organization',
  purpose TEXT,
  founder_id TEXT REFERENCES entities(id),
  base_id TEXT REFERENCES entities(id),
  status TEXT
);

CREATE TABLE memberships (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  role TEXT,
  joined_production_id TEXT REFERENCES entities(id),
  left_production_id TEXT REFERENCES entities(id),
  status_note TEXT,
  confidence TEXT NOT NULL DEFAULT 'high',
  UNIQUE (org_id, member_id)
);

CREATE TABLE events (
  entity_id TEXT PRIMARY KEY REFERENCES entities(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  story_date TEXT,
  story_year INTEGER,
  location_id TEXT REFERENCES entities(id),
  production_id TEXT REFERENCES entities(id),
  cause TEXT,
  outcome TEXT
);

CREATE TABLE event_phases (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  UNIQUE (event_id, seq)
);

CREATE TABLE timeline_entries (
  id TEXT PRIMARY KEY,
  entity_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  continuity_id TEXT NOT NULL REFERENCES continuities(id),
  branch TEXT NOT NULL DEFAULT 'main',
  year INTEGER,
  date_label TEXT NOT NULL,
  sort_key REAL NOT NULL,
  certainty TEXT NOT NULL DEFAULT 'established',
  note TEXT
);
CREATE INDEX idx_timeline_sort ON timeline_entries(continuity_id, sort_key);

CREATE TABLE cameos (
  id TEXT PRIMARY KEY,
  production_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  character_id TEXT REFERENCES entities(id),
  description TEXT NOT NULL,
  significance TEXT,
  setup_for_id TEXT REFERENCES entities(id),
  resolution TEXT NOT NULL DEFAULT 'unresolved',
  interpretation TEXT NOT NULL DEFAULT 'confirmed',
  spoiler_level INTEGER NOT NULL DEFAULT 2
);

CREATE TABLE theories (
  entity_id TEXT PRIMARY KEY REFERENCES entities(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  explanation TEXT,
  last_checked TEXT
);

CREATE TABLE theory_evidence (
  id TEXT PRIMARY KEY,
  theory_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  stance TEXT NOT NULL,
  text TEXT NOT NULL,
  production_id TEXT REFERENCES entities(id)
);

CREATE TABLE concepts (
  entity_id TEXT PRIMARY KEY REFERENCES entities(id) ON DELETE CASCADE,
  analogy TEXT,
  marvel_rule TEXT,
  real_science TEXT,
  misunderstandings TEXT
);

-- ---------- Learning ----------
CREATE TABLE learning_paths (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  tier TEXT NOT NULL,
  description TEXT NOT NULL,
  why TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE learning_modules (
  id TEXT PRIMARY KEY,
  path_id TEXT NOT NULL REFERENCES learning_paths(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  entity_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  priority TEXT NOT NULL,
  why TEXT,
  UNIQUE (path_id, seq)
);

CREATE TABLE quizzes (
  id TEXT PRIMARY KEY,
  topic TEXT NOT NULL,
  question TEXT NOT NULL,
  options TEXT NOT NULL,
  answer_index INTEGER NOT NULL,
  explanation TEXT NOT NULL,
  entity_id TEXT REFERENCES entities(id)
);

CREATE TABLE doomsday_cast (
  id TEXT PRIMARY KEY,
  actor TEXT NOT NULL,
  character_name TEXT,
  character_id TEXT REFERENCES entities(id),
  status TEXT NOT NULL,
  announced_on TEXT,
  source_id TEXT REFERENCES sources(id),
  note TEXT
);

-- ---------- Editorial workflow ----------
CREATE TABLE content_verification (
  id TEXT PRIMARY KEY,
  entity_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  note TEXT,
  verified_by TEXT,
  verified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE pending_updates (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  detail TEXT,
  payload TEXT,
  source_id TEXT REFERENCES sources(id),
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  reviewed_at TIMESTAMP
);

CREATE TABLE research_backlog (
  id TEXT PRIMARY KEY,
  area TEXT NOT NULL,
  title TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'normal',
  entity_id TEXT REFERENCES entities(id) ON DELETE CASCADE
);

-- ---------- Local user data (single local profile) ----------
CREATE TABLE user_favorites (
  entity_id TEXT PRIMARY KEY REFERENCES entities(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE user_notes (
  id TEXT PRIMARY KEY,
  entity_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE watch_progress (
  entity_id TEXT PRIMARY KEY REFERENCES entities(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE learning_progress (
  module_id TEXT PRIMARY KEY REFERENCES learning_modules(id) ON DELETE CASCADE,
  completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE recently_viewed (
  entity_id TEXT PRIMARY KEY REFERENCES entities(id) ON DELETE CASCADE,
  viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE revision_flags (
  entity_id TEXT PRIMARY KEY REFERENCES entities(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE search_history (
  id TEXT PRIMARY KEY,
  query TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE quiz_attempts (
  id TEXT PRIMARY KEY,
  quiz_id TEXT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  correct INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE user_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
