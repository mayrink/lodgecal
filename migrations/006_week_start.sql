-- First day of the week, as an ISO day number: 1 = Monday, 7 = Sunday.
ALTER TABLE lodge_settings ADD COLUMN week_start INTEGER NOT NULL DEFAULT 7;
