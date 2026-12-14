/**
 * Wrapper de IndexedDB com tratamento robusto de erros.
 * Lida com quota excedida, navegador privado, e outras falhas.
 */

export class IndexedDBError extends Error {
  code: "quota_exceeded" | "not_supported" | "blocked" | "version_error" | "unknown";
  
  constructor(code: IndexedDBError["code"], message: string, cause?: Error) {
    super(message);
    this.name = "IndexedDBError";
    this.code = code;
    if (cause) {
      this.cause = cause;
    }
  }
}

/**
 * Verifica se IndexedDB está disponível no navegador.
 */
export function isIndexedDBAvailable(): boolean {
  if (typeof window === "undefined") return false;
  if (!window.indexedDB) return false;
  
  // Alguns navegadores têm indexedDB mas não funciona (modo privado)
  try {
    const testDB = window.indexedDB.open("test");
    testDB.onerror = () => testDB.result?.close();
    testDB.onsuccess = () => testDB.result?.close();
    return true;
  } catch {
    return false;
  }
}

/**
 * Estima o espaço disponível em IndexedDB (quando suportado).
 */
export async function getStorageEstimate(): Promise<{
  usage: number;
  quota: number;
  percentage: number;
} | null> {
  if (!navigator.storage || !navigator.storage.estimate) {
    return null;
  }
  
  try {
    const estimate = await navigator.storage.estimate();
    const usage = estimate.usage || 0;
    const quota = estimate.quota || 0;
    const percentage = quota > 0 ? (usage / quota) * 100 : 0;
    
    return { usage, quota, percentage };
  } catch {
    return null;
  }
}

/**
 * Wrapper seguro para operações de IndexedDB com tratamento de erros.
 */
export async function safeIndexedDBOperation<T>(
  operation: () => Promise<T>,
  operationName: string
): Promise<{ success: true; data: T } | { success: false; error: IndexedDBError }> {
  if (!isIndexedDBAvailable()) {
    return {
      success: false,
      error: new IndexedDBError(
        "not_supported",
        "IndexedDB não está disponível neste navegador. Pode estar em modo privado/anônimo."
      ),
    };
  }

  try {
    const data = await operation();
    return { success: true, data };
  } catch (error) {
    const err = error as Error;
    
    // Quota excedida
    if (
      err.name === "QuotaExceededError" ||
      (err as DOMException).code === 22 ||
      err.message?.includes("quota")
    ) {
      const estimate = await getStorageEstimate();
      let message = `Não há espaço suficiente no navegador para salvar os dados (${operationName}).`;
      
      if (estimate) {
        const usageMB = (estimate.usage / 1048576).toFixed(1);
        const quotaMB = (estimate.quota / 1048576).toFixed(1);
        message += ` Uso atual: ${usageMB} MB de ${quotaMB} MB (${estimate.percentage.toFixed(1)}%).`;
      }
      
      message += " Limpe dados antigos ou libere espaço no navegador.";
      
      return {
        success: false,
        error: new IndexedDBError("quota_exceeded", message, err),
      };
    }
    
    // Banco bloqueado
    if (err.name === "BlockedError") {
      return {
        success: false,
        error: new IndexedDBError(
          "blocked",
          `A operação "${operationName}" foi bloqueada. Feche outras abas deste site e tente novamente.`,
          err
        ),
      };
    }
    
    // Erro de versão
    if (err.name === "VersionError") {
      return {
        success: false,
        error: new IndexedDBError(
          "version_error",
          `Erro de versão do banco de dados (${operationName}). Tente recarregar a página.`,
          err
        ),
      };
    }
    
    // Erro desconhecido
    return {
      success: false,
      error: new IndexedDBError(
        "unknown",
        `Erro ao executar "${operationName}": ${err.message || "Erro desconhecido"}`,
        err
      ),
    };
  }
}

/**
 * Limpa dados antigos do IndexedDB para liberar espaço.
 * Retorna o número de itens removidos.
 */
export async function clearOldData(
  dbName: string,
  storeName: string,
  keepLastN: number
): Promise<number> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName);
    
    request.onerror = () => reject(request.error);
    
    request.onsuccess = () => {
      const db = request.result;
      
      try {
        const transaction = db.transaction(storeName, "readwrite");
        const store = transaction.objectStore(storeName);
        const getAllRequest = store.getAll();
        
        getAllRequest.onsuccess = () => {
          const records = getAllRequest.result;
          
          if (records.length <= keepLastN) {
            db.close();
            resolve(0);
            return;
          }
          
          // Remove os mais antigos (mantém apenas os últimos N)
          const toRemove = records.slice(0, records.length - keepLastN);
          let removed = 0;
          
          toRemove.forEach((record) => {
            if (record.id) {
              store.delete(record.id);
              removed++;
            }
          });
          
          transaction.oncomplete = () => {
            db.close();
            resolve(removed);
          };
          
          transaction.onerror = () => {
            db.close();
            reject(transaction.error);
          };
        };
        
        getAllRequest.onerror = () => {
          db.close();
          reject(getAllRequest.error);
        };
      } catch (error) {
        db.close();
        reject(error);
      }
    };
  });
}

/**
 * Verifica a saúde do IndexedDB e retorna diagnóstico.
 */
export async function diagnoseIndexedDB(): Promise<{
  available: boolean;
  storage: { usage: number; quota: number; percentage: number } | null;
  issues: string[];
}> {
  const available = isIndexedDBAvailable();
  const storage = await getStorageEstimate();
  const issues: string[] = [];
  
  if (!available) {
    issues.push("IndexedDB não está disponível (modo privado ou navegador não suportado)");
  }
  
  if (storage && storage.percentage > 90) {
    issues.push(`Armazenamento quase cheio (${storage.percentage.toFixed(1)}%)`);
  }
  
  if (storage && storage.percentage > 95) {
    issues.push("Armazenamento crítico - limpe dados antigos urgentemente");
  }
  
  return { available, storage, issues };
}
