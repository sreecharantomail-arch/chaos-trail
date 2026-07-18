/**
 * AssetLoader.ts - Asset Loading System
 * 
 * Centralized asset management for all game resources.
 * Handles loading, caching, and retrieval of:
 * - Images/Sprites
 * - Audio files
 * - JSON data files
 * - Fonts
 * 
 * Features:
 * - Progress tracking
 * - Caching
 * - Preloading
 * - Error handling
 * 
 * @author Chaos Trial Team
 * @version 1.0.0
 */

import EventBus from './EventBus';
import { EVENTS } from '../utils/Constants';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type AssetType = 'image' | 'audio' | 'json' | 'font';

export interface Asset {
  id: string;
  type: AssetType;
  url: string;
  data: any;
  loaded: boolean;
  error: string | null;
}

export interface LoadProgress {
  total: number;
  loaded: number;
  failed: number;
  percentage: number;
  currentAsset: string | null;
}

export type ProgressCallback = (progress: LoadProgress) => void;

// ============================================================================
// ASSET LOADER CLASS
// ============================================================================

/**
 * Manages all game asset loading and caching.
 */
export class AssetLoader {
  private static instance: AssetLoader | null = null;

  private assets: Map<string, Asset> = new Map();
  private loadQueue: Array<{ id: string; url: string; type: AssetType }> = [];
  private isLoading: boolean = false;
  private progressCallback: ProgressCallback | null = null;
  
  // Base path for assets
  private basePath: string = '/game/assets/';
  private dataPath: string = '/game/data/';

  // -------------------------------------------------------------------------
  // CONSTRUCTOR & SINGLETON
  // -------------------------------------------------------------------------

  private constructor() {
    // Private for singleton
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): AssetLoader {
    if (!AssetLoader.instance) {
      AssetLoader.instance = new AssetLoader();
    }
    return AssetLoader.instance;
  }

  /**
   * Destroy instance (for cleanup)
   */
  public static destroyInstance(): void {
    if (AssetLoader.instance) {
      AssetLoader.instance.clearAll();
      AssetLoader.instance = null;
    }
  }

  // -------------------------------------------------------------------------
  // PATH CONFIGURATION
  // -------------------------------------------------------------------------

  /**
   * Set base path for assets
   */
  public setBasePath(path: string): void {
    this.basePath = path;
  }

  /**
   * Set base path for data files
   */
  public setDataPath(path: string): void {
    this.dataPath = path;
  }

  /**
   * Get full URL for an asset
   */
  public getAssetUrl(path: string, isData: boolean = false): string {
    const basePath = isData ? this.dataPath : this.basePath;
    return `${basePath}${path}`;
  }

  // -------------------------------------------------------------------------
  // ASSET REGISTRATION
  // -------------------------------------------------------------------------

  /**
   * Register an image asset
   */
  public registerImage(id: string, path: string): AssetLoader {
    this.loadQueue.push({
      id,
      url: this.getAssetUrl(path),
      type: 'image',
    });
    return this;
  }

  /**
   * Register an audio asset
   */
  public registerAudio(id: string, path: string): AssetLoader {
    this.loadQueue.push({
      id,
      url: this.getAssetUrl(path),
      type: 'audio',
    });
    return this;
  }

  /**
   * Register a JSON data file
   */
  public registerJSON(id: string, path: string, isData: boolean = true): AssetLoader {
    this.loadQueue.push({
      id,
      url: this.getAssetUrl(path, isData),
      type: 'json',
    });
    return this;
  }

  /**
   * Register a font
   */
  public registerFont(id: string, path: string, family: string): AssetLoader {
    this.loadQueue.push({
      id,
      url: this.getAssetUrl(path),
      type: 'font',
    });
    // Store font family name with the ID
    const asset: Asset = {
      id,
      type: 'font',
      url: this.getAssetUrl(path),
      data: { family },
      loaded: false,
      error: null,
    };
    this.assets.set(id, asset);
    return this;
  }

  // -------------------------------------------------------------------------
  // LOADING
  // -------------------------------------------------------------------------

  /**
   * Set progress callback
   */
  public onProgress(callback: ProgressCallback): AssetLoader {
    this.progressCallback = callback;
    return this;
  }

  /**
   * Start loading all registered assets
   */
  public async loadAll(): Promise<void> {
    if (this.isLoading) {
      console.warn('[AssetLoader] Already loading');
      return;
    }

    this.isLoading = true;

    const progress: LoadProgress = {
      total: this.loadQueue.length,
      loaded: 0,
      failed: 0,
      percentage: 0,
      currentAsset: null,
    };

    EventBus.emit(EVENTS.LOAD_PROGRESS, progress);

    console.log(`[AssetLoader] Starting to load ${progress.total} assets...`);

    for (const item of this.loadQueue) {
      progress.currentAsset = item.id;

      try {
        await this.loadAsset(item);
        progress.loaded++;
      } catch (error) {
        console.error(`[AssetLoader] Failed to load "${item.id}":`, error);
        progress.failed++;
      }

      progress.percentage = Math.round(
        ((progress.loaded + progress.failed) / progress.total) * 100
      );

      this.progressCallback?.(progress);
      EventBus.emit(EVENTS.LOAD_PROGRESS, { ...progress });
    }

    this.isLoading = false;
    this.loadQueue = [];

    console.log(
      `[AssetLoader] Loading complete: ${progress.loaded} loaded, ${progress.failed} failed`
    );

    if (progress.failed === 0) {
      EventBus.emit(EVENTS.ASSETS_LOADED, progress);
    } else {
      EventBus.emit(EVENTS.LOAD_ERROR, { failed: progress.failed });
    }
  }

  /**
   * Load a single asset
   */
  private async loadAsset(item: { id: string; url: string; type: AssetType }): Promise<void> {
    let data: any;

    switch (item.type) {
      case 'image':
        data = await this.loadImage(item.url);
        break;
      case 'audio':
        data = await this.loadAudio(item.url);
        break;
      case 'json':
        data = await this.loadJSON(item.url);
        break;
      case 'font':
        data = await this.loadFont(item.url, item.id);
        break;
      default:
        throw new Error(`Unknown asset type: ${item.type}`);
    }

    // Update or create asset entry
    const existingAsset = this.assets.get(item.id);
    if (existingAsset) {
      existingAsset.data = data;
      existingAsset.loaded = true;
    } else {
      this.assets.set(item.id, {
        id: item.id,
        type: item.type,
        url: item.url,
        data,
        loaded: true,
        error: null,
      });
    }
  }

  // -------------------------------------------------------------------------
  // INDIVIDUAL LOADERS
  // -------------------------------------------------------------------------

  private loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Failed to load image: ${url}`));
      image.src = url;
    });
  }

  private loadAudio(url: string): Promise<HTMLAudioElement> {
    return new Promise((resolve, reject) => {
      const audio = new Audio();
      audio.oncanplaythrough = () => resolve(audio);
      audio.onerror = () => reject(new Error(`Failed to load audio: ${url}`));
      audio.src = url;
    });
  }

  private async loadJSON(url: string): Promise<any> {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      throw new Error(`Failed to load JSON: ${url}`);
    }
  }

  private async loadFont(url: string, id: string): Promise<any> {
    try {
      const existingAsset = this.assets.get(id);
      const family = existingAsset?.data?.family || 'CustomFont';

      const font = new FontFace(family, `url(${url})`);
      await font.load();
      document.fonts.add(font);

      return { family, font };
    } catch (error) {
      throw new Error(`Failed to load font: ${url}`);
    }
  }

  // -------------------------------------------------------------------------
  // ASSET RETRIEVAL
  // -------------------------------------------------------------------------

  /**
   * Get a loaded asset by ID
   */
  public get<T = any>(id: string): T | null {
    const asset = this.assets.get(id);
    
    if (!asset) {
      console.warn(`[AssetLoader] Asset not found: "${id}"`);
      return null;
    }

    if (!asset.loaded) {
      console.warn(`[AssetLoader] Asset not loaded yet: "${id}"`);
      return null;
    }

    return asset.data as T;
  }

  /**
   * Get an image asset
   */
  public getImage(id: string): HTMLImageElement | null {
    return this.get<HTMLImageElement>(id);
  }

  /**
   * Get an audio asset
   */
  public getAudio(id: string): HTMLAudioElement | null {
    return this.get<HTMLAudioElement>(id);
  }

  /**
   * Get a JSON data asset
   */
  public getJSON<T = any>(id: string): T | null {
    return this.get<T>(id);
  }

  /**
   * Check if asset is loaded
   */
  public isLoaded(id: string): boolean {
    return this.assets.get(id)?.loaded ?? false;
  }

  /**
   * Check if all registered assets are loaded
   */
  public areAllLoaded(): boolean {
    for (const [, asset] of this.assets) {
      if (!asset.loaded) return false;
    }
    return true;
  }

  // -------------------------------------------------------------------------
  // DYNAMIC LOADING
  // -------------------------------------------------------------------------

  /**
   * Load a single asset dynamically (not from queue)
   */
  public async loadSingle<T = any>(
    id: string,
    url: string,
    type: AssetType
  ): Promise<T> {
    // Check cache first
    const cached = this.assets.get(id);
    if (cached?.loaded) {
      return cached.data as T;
    }

    try {
      await this.loadAsset({ id, url, type });
      return this.get<T>(id)!;
    } catch (error) {
      console.error(`[AssetLoader] Failed to load "${id}":`, error);
      throw error;
    }
  }

  /**
   * Load a level data file
   */
  public async loadLevel(levelId: string): Promise<any> {
    return this.loadSingle(levelId, this.getAssetUrl(`levels/${levelId}.json`, true), 'json');
  }

  /**
   * Load enemy config
   */
  public async loadEnemyConfig(enemyId: string): Promise<any> {
    return this.loadSingle(enemyId, this.getAssetUrl(`enemies/${enemyId}.json`, true), 'json');
  }

  // -------------------------------------------------------------------------
  // MANAGEMENT
  // -------------------------------------------------------------------------

  /**
   * Get list of all registered asset IDs
   */
  public getAssetIds(): string[] {
    return Array.from(this.assets.keys());
  }

  /**
   * Get asset info
   */
  public getAssetInfo(id: string): Asset | null {
    return this.assets.get(id) || null;
  }

  /**
   * Unload and remove an asset
   */
  public unload(id: string): void {
    const asset = this.assets.get(id);
    if (asset) {
      // Clean up based on type
      if (asset.type === 'image' && asset.data instanceof HTMLImageElement) {
        asset.data.src = '';
      } else if (asset.type === 'audio' && asset.data instanceof HTMLAudioElement) {
        asset.data.pause();
        asset.data.src = '';
      }

      this.assets.delete(id);
      console.log(`[AssetLoader] Unloaded: "${id}"`);
    }
  }

  /**
   * Clear all cached assets
   */
  public clearAll(): void {
    for (const [id] of this.assets) {
      this.unload(id);
    }
    this.loadQueue = [];
    console.log('[AssetLoader] Cleared all assets');
  }

  /**
   * Clear load queue without unloading
   */
  public clearQueue(): void {
    this.loadQueue = [];
  }
}

// ============================================================================
// ADDITIONAL EVENTS TO CONSTANTS
// ============================================================================

declare module '../utils/Constants' {
  interface EventsType {
    LOAD_PROGRESS: 'LOAD_PROGRESS';
    ASSETS_LOADED: 'ASSETS_LOADED';
    LOAD_ERROR: 'LOAD_ERROR';
  }
}

(EVENTS as any).LOAD_PROGRESS = 'LOAD_PROGRESS';
(EVENTS as any).ASSETS_LOADED = 'ASSETS_LOADED';
(EVENTS as any).LOAD_ERROR = 'LOAD_ERROR';

// ============================================================================
// EXPORT SINGLETON
// ============================================================================

export default AssetLoader.getInstance();
