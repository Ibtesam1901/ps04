import { dbAdapter } from '../adapters/databaseAdapter';
import { supabaseAdapter } from '../adapters/supabaseAdapter';
import { VaultDocument } from '@unified-vault/shared';

export class DocumentRepository {
  public async findByOwnerId(ownerId: string): Promise<VaultDocument[]> {
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { data, error } = await client
          .from('documents')
          .select('*')
          .eq('owner_id', ownerId)
          .order('created_at', { ascending: false });

        if (error) {
          console.warn('[SUPABASE DOC_REPO] findByOwnerId error:', error.message);
        } else if (data) {
          const seen = new Set<string>();
          const docs: VaultDocument[] = [];
          for (const d of data) {
            if (!seen.has(d.id)) {
              seen.add(d.id);
              docs.push({
                id: d.id,
                owner_id: d.owner_id,
                category: d.category,
                display_name: d.display_name,
                original_filename: d.original_filename,
                mime_type: d.mime_type,
                file_size: d.file_size,
                storage_key: d.storage_key,
                created_at: d.created_at,
                updated_at: d.updated_at,
              });
            }
          }
          return docs;
        }
      } catch (err: any) {
        console.warn('[SUPABASE DOC_REPO] Network error, fallback to local store:', err.message);
      }
    }

    const state = dbAdapter.getState();
    const local = state.documents.filter((d) => d.owner_id === ownerId);
    const seen = new Set<string>();
    return local
      .filter((d) => {
        if (seen.has(d.id)) return false;
        seen.add(d.id);
        return true;
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public async findById(id: string): Promise<VaultDocument | undefined> {
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { data, error } = await client
          .from('documents')
          .select('*')
          .eq('id', id)
          .maybeSingle();

        if (error) {
          console.warn('[SUPABASE DOC_REPO] findById error:', error.message);
        } else if (data) {
          return {
            id: data.id,
            owner_id: data.owner_id,
            category: data.category,
            display_name: data.display_name,
            original_filename: data.original_filename,
            mime_type: data.mime_type,
            file_size: data.file_size,
            storage_key: data.storage_key,
            created_at: data.created_at,
            updated_at: data.updated_at,
          };
        }
      } catch (err: any) {
        console.warn('[SUPABASE DOC_REPO] Network error, fallback to local store:', err.message);
      }
    }
    return dbAdapter.getState().documents.find((d) => d.id === id);
  }

  public async findByIdAndOwner(id: string, ownerId: string): Promise<VaultDocument | undefined> {
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { data, error } = await client
          .from('documents')
          .select('*')
          .eq('id', id)
          .eq('owner_id', ownerId)
          .maybeSingle();

        if (error) {
          console.warn('[SUPABASE DOC_REPO] findByIdAndOwner error:', error.message);
        } else if (data) {
          return {
            id: data.id,
            owner_id: data.owner_id,
            category: data.category,
            display_name: data.display_name,
            original_filename: data.original_filename,
            mime_type: data.mime_type,
            file_size: data.file_size,
            storage_key: data.storage_key,
            created_at: data.created_at,
            updated_at: data.updated_at,
          };
        }
      } catch (err: any) {
        console.warn('[SUPABASE DOC_REPO] Network error, fallback to local store:', err.message);
      }
    }
    return dbAdapter.getState().documents.find((d) => d.id === id && d.owner_id === ownerId);
  }

  public async create(doc: VaultDocument): Promise<VaultDocument> {
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { error } = await client.from('documents').insert({
          id: doc.id,
          owner_id: doc.owner_id,
          category: doc.category,
          display_name: doc.display_name,
          original_filename: doc.original_filename,
          mime_type: doc.mime_type,
          file_size: doc.file_size,
          storage_key: doc.storage_key,
          created_at: doc.created_at,
          updated_at: doc.updated_at,
        });

        if (error) {
          const isNetworkError = error.message?.includes('fetch failed') || error.message?.includes('Failed to fetch');
          if (isNetworkError) {
            console.warn('[SUPABASE DOC_REPO] Network offline during create, fallback to local store:', error.message);
          } else {
            console.error('[SUPABASE DOC_REPO] create error:', error.message);
            throw new Error(`Database error creating document: ${error.message}`);
          }
        }
      } catch (err: any) {
        if (err.message?.includes('Database error')) throw err;
        console.warn('[SUPABASE DOC_REPO] Network error during create:', err.message);
      }
    }

    // Keep local store synchronized without duplicates
    const state = dbAdapter.getState();
    const idx = state.documents.findIndex((d) => d.id === doc.id);
    if (idx >= 0) {
      state.documents[idx] = doc;
    } else {
      state.documents.push(doc);
    }
    dbAdapter.saveState();
    return doc;
  }

  public async update(doc: VaultDocument): Promise<VaultDocument> {
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { error } = await client
          .from('documents')
          .update({
            category: doc.category,
            display_name: doc.display_name,
            original_filename: doc.original_filename,
            mime_type: doc.mime_type,
            file_size: doc.file_size,
            storage_key: doc.storage_key,
            updated_at: doc.updated_at,
          })
          .eq('id', doc.id)
          .eq('owner_id', doc.owner_id);

        if (error) {
          const isNetworkError = error.message?.includes('fetch failed') || error.message?.includes('Failed to fetch');
          if (isNetworkError) {
            console.warn('[SUPABASE DOC_REPO] Network offline during update, fallback to local store:', error.message);
          } else {
            console.error('[SUPABASE DOC_REPO] update error:', error.message);
            throw new Error(`Database error updating document: ${error.message}`);
          }
        }
      } catch (err: any) {
        if (err.message?.includes('Database error')) throw err;
        console.warn('[SUPABASE DOC_REPO] Network error during update:', err.message);
      }
    }

    // Keep local store synchronized without duplicates
    const state = dbAdapter.getState();
    const idx = state.documents.findIndex((d) => d.id === doc.id && d.owner_id === doc.owner_id);
    if (idx >= 0) {
      state.documents[idx] = doc;
    } else {
      state.documents.push(doc);
    }
    dbAdapter.saveState();
    return doc;
  }

  public async delete(id: string, ownerId: string): Promise<boolean> {
    let deletedInSupabase = false;
    if (supabaseAdapter.isAvailable) {
      try {
        const client = supabaseAdapter.getClient();
        const { error, count } = await client
          .from('documents')
          .delete({ count: 'exact' })
          .eq('id', id)
          .eq('owner_id', ownerId);

        if (!error && count && count > 0) {
          deletedInSupabase = true;
        }
      } catch (err: any) {
        console.warn('[SUPABASE DOC_REPO] delete error:', err.message);
      }
    }

    const state = dbAdapter.getState();
    const initialLen = state.documents.length;
    state.documents = state.documents.filter((d) => !(d.id === id && d.owner_id === ownerId));
    if (state.documents.length < initialLen) {
      dbAdapter.saveState();
      return true;
    }
    return deletedInSupabase;
  }
}

export const documentRepository = new DocumentRepository();
