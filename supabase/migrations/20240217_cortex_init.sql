-- Enable the pgvector extension to work with embedding vectors
create extension if not exists vector;

-- Create a table to store your documents
create table
  documents_embeddings (
    id bigserial primary key,
    content text, -- corresponds to Document.pageContent
    metadata jsonb, -- corresponds to Document.metadata
    embedding vector (768) -- 768 dimensions for Gemini text-embedding-004
  );

-- Create a function to search for documents
create function match_documents (
  query_embedding vector (768),
  match_threshold float,
  match_count int
) returns table (
  id bigint,
  content text,
  metadata jsonb,
  similarity float
) language plpgsql stable as $$
begin
  return query
  select
    documents_embeddings.id,
    documents_embeddings.content,
    documents_embeddings.metadata,
    1 - (documents_embeddings.embedding <=> query_embedding) as similarity
  from documents_embeddings
  where 1 - (documents_embeddings.embedding <=> query_embedding) > match_threshold
  order by similarity desc
  limit match_count;
end;
$$;

-- Enable RLS
alter table documents_embeddings enable row level security;

-- Policy to allow authenticated users to select
create policy "Allow authenticated users to read documents"
on documents_embeddings for select
to authenticated
using (true);

-- Policy to allow authenticated users to insert (e.g., via edge function or server action)
create policy "Allow authenticated users to insert documents"
on documents_embeddings for insert
to authenticated
with check (true);
