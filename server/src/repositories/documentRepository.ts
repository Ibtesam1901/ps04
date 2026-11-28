import { dbAdapter } from '../adapters/databaseAdapter';
import { VaultDocument } from '@unified-vault/shared';

export class DocumentRepository {
  public findByOwnerId(ownerId: string): VaultDocument[] {
    return dbAdapter.getState().documents.filter((d) => d.owner_id === ownerId);
  }

  public findById(id: string): VaultDocument | undefined {
    return dbAdapter.getState().documents.find((d) => d.id === id);
  }

  public findByIdAndOwner(id: string, ownerId: string): VaultDocument | undefined {
    return dbAdapter.getState().documents.find((d) => d.id === id && d.owner_id === ownerId);
  }

  public create(doc: VaultDocument): VaultDocument {
    dbAdapter.getState().documents.push(doc);
    dbAdapter.saveState();
    return doc;
  }

  public delete(id: string, ownerId: string): boolean {
    const state = dbAdapter.getState();
    const initialLen = state.documents.length;
    state.documents = state.documents.filter((d) => !(d.id === id && d.owner_id === ownerId));
    if (state.documents.length < initialLen) {
      dbAdapter.saveState();
      return true;
    }
    return false;
  }
}

export const documentRepository = new DocumentRepository();
