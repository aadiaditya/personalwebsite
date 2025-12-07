-- SQL Script to set up document metadata table in Supabase
-- Run this in your Supabase SQL Editor

-- Create the document_metadata table
CREATE TABLE IF NOT EXISTS document_metadata (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  file_name TEXT NOT NULL UNIQUE,
  categories TEXT[] NOT NULL DEFAULT '{}',
  uploaded_at TIMESTAMP DEFAULT NOW()
);

-- Enable Row Level Security (RLS)
ALTER TABLE document_metadata ENABLE ROW LEVEL SECURITY;

-- Create policy to allow all operations for authenticated users
-- (Since you're using password protection in the app, you can allow all operations)
CREATE POLICY "Allow all operations for everyone" ON document_metadata
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Alternative: If you want to restrict to authenticated users only
-- CREATE POLICY "Allow all for authenticated users" ON document_metadata
--   FOR ALL
--   USING (auth.role() = 'authenticated')
--   WITH CHECK (auth.role() = 'authenticated');

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_document_metadata_file_name ON document_metadata(file_name);
CREATE INDEX IF NOT EXISTS idx_document_metadata_categories ON document_metadata USING GIN(categories);

-- Grant permissions (if needed)
GRANT ALL ON document_metadata TO anon;
GRANT ALL ON document_metadata TO authenticated;


