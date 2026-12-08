// The art layer: hand-drawn kit + doodle animals + world props (pow, hud, stamp) + worlds. Import this once (Reel.tsx, Showcase) so every piece
// name is registered.
import {registerPieces} from './Pieces';
import {Buddy} from './buddy';
import {Hud, Pow, Stamp} from './props';

registerPieces({buddy: Buddy, pow: Pow, hud: Hud, stamp: Stamp});

export {ArtPieces} from './Pieces';
export type {ArtSpec, ArtPiece, ArtRange, ArtId} from './types';
