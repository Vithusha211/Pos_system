import type { BookPosAPI } from "../preload/preload";

declare global {
  interface Window {
    bookPos: BookPosAPI;
  }
}

export {};
