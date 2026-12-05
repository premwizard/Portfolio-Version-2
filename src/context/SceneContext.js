import { createContext } from 'react';

/**
 * True once the page behind the welcome intro is actually visible
 * (intro finished, or its reveal animation has started). Heavy canvas/WebGL
 * scenes use it to avoid rendering frames nobody can see.
 */
export const SceneActiveContext = createContext(true);
