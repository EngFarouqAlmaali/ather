/* ================================================================
   AETHER INDEXEDDB MODULE — PERSISTENT AUDIO STORAGE
   ================================================================ */
"use strict";

const DB_NAME = "AetherAudioDB";
const DB_VERSION = 1;
const STORE_NAME = "audioFiles";
let dbInstance = null;

function openDatabase() {
    return new Promise((resolve, reject) => {
        if (dbInstance && dbInstance.name === DB_NAME) {
            return resolve(dbInstance);
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: "id" });
            }
        };

        request.onsuccess = (event) => {
            dbInstance = event.target.result;
            resolve(dbInstance);
        };

        request.onerror = (event) => {
            console.error("[IndexedDB] Error opening database:", event.target.error);
            reject(event.target.error);
        };
    });
}

async function saveAudioToIndexedDB(file, dataUrl) {
    try {
        const db = await openDatabase();
        const transaction = db.transaction([STORE_NAME], "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        // Create a unique id for this audio record
        const timestamp = Date.now();
        const recordId = `audio_${timestamp}`;

        const record = {
            id: recordId,
            name: file.name,
            type: file.type,
            data: dataUrl,
            lastUpdated: timestamp
        };

        // Save the audio record
        await new Promise((resolve, reject) => {
            const request = store.put(record);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });

        // Also update 'lastUploadedAudio' pointer for backward compatibility
        const pointer = {
            id: "lastUploadedAudio",
            ref: recordId,
            name: file.name,
            type: file.type,
            lastUpdated: timestamp
        };

        await new Promise((resolve, reject) => {
            const req = store.put(pointer);
            req.onsuccess = () => resolve();
            req.onerror = () => reject(req.error);
        });

        console.log("[IndexedDB] Audio saved successfully", recordId);
        return recordId;
    } catch (error) {
        console.error("[IndexedDB] Save failed:", error);
        return null;
    }
}

async function loadAudioFromIndexedDB() {
    try {
        const db = await openDatabase();
        const transaction = db.transaction([STORE_NAME], "readonly");
        const store = transaction.objectStore(STORE_NAME);

        return await new Promise((resolve, reject) => {
            const request = store.get("lastUploadedAudio");
            request.onsuccess = () => {
                const result = request.result;
                if (result && result.data) {
                    console.log("[IndexedDB] Audio loaded:", result.name);
                    // If this is a pointer record (lastUploadedAudio), resolve the actual record
                    if (result && result.ref) {
                        // fetch referenced audio
                        const refReq = store.get(result.ref);
                        refReq.onsuccess = () => {
                            const r = refReq.result;
                            if (r && r.data) {
                                resolve({ name: r.name, type: r.type, data: r.data, id: r.id });
                            } else {
                                resolve(null);
                            }
                        };
                        refReq.onerror = () => resolve(null);
                    } else {
                        resolve({
                            name: result.name,
                            type: result.type,
                            data: result.data,
                            id: result.id
                        });
                    }
                } else {
                    resolve(null);
                }
            };
            request.onerror = () => reject(request.error);
        });
    } catch (error) {
        console.error("[IndexedDB] Load failed:", error);
        return null;
    }
}

async function deleteAudioFromIndexedDB() {
    try {
        const db = await openDatabase();
        const transaction = db.transaction([STORE_NAME], "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        await new Promise((resolve, reject) => {
            const request = store.delete("lastUploadedAudio");
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
        console.log("[IndexedDB] Audio deleted");
        return true;
    } catch (error) {
        console.error("[IndexedDB] Delete failed:", error);
        return false;
    }
}

// Delete a specific audio record by id
async function deleteAudioById(id) {
    try {
        const db = await openDatabase();
        const transaction = db.transaction([STORE_NAME], "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        await new Promise((resolve, reject) => {
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
        console.log("[IndexedDB] Audio deleted:", id);
        return true;
    } catch (error) {
        console.error("[IndexedDB] Delete failed:", error);
        return false;
    }
}

// List all stored audio records (excluding pointer-only entries)
async function listAllAudio() {
    try {
        const db = await openDatabase();
        const transaction = db.transaction([STORE_NAME], "readonly");
        const store = transaction.objectStore(STORE_NAME);

        return await new Promise((resolve, reject) => {
            const items = [];
            const request = store.openCursor();
            request.onsuccess = (event) => {
                const cursor = event.target.result;
                if (cursor) {
                    const rec = cursor.value;
                    // Skip pointer entries that only reference others
                    if (rec && rec.id && rec.id !== 'lastUploadedAudio' && !rec.ref) {
                        items.push({ id: rec.id, name: rec.name, type: rec.type, lastUpdated: rec.lastUpdated });
                    }
                    cursor.continue();
                } else {
                    resolve(items.sort((a, b) => b.lastUpdated - a.lastUpdated));
                }
            };
            request.onerror = () => reject(request.error);
        });
    } catch (error) {
        console.error("[IndexedDB] List failed:", error);
        return [];
    }
}

// Get a specific audio record by id
async function getAudioById(id) {
    try {
        const db = await openDatabase();
        const transaction = db.transaction([STORE_NAME], "readonly");
        const store = transaction.objectStore(STORE_NAME);
        return await new Promise((resolve, reject) => {
            const request = store.get(id);
            request.onsuccess = () => {
                const result = request.result;
                if (result && result.data) {
                    resolve({ id: result.id, name: result.name, type: result.type, data: result.data });
                } else {
                    resolve(null);
                }
            };
            request.onerror = () => reject(request.error);
        });
    } catch (error) {
        console.error("[IndexedDB] getAudioById failed:", error);
        return null;
    }
}
