// Fonts the art styles use (Google Fonts, OFL). Hand-written ones for the hand-drawn kit, one per world otherwise.
import {loadFont as caveat} from '@remotion/google-fonts/Caveat';
import {loadFont as patrick} from '@remotion/google-fonts/PatrickHand';
import {loadFont as gaegu} from '@remotion/google-fonts/Gaegu';
import {loadFont as bangers} from '@remotion/google-fonts/Bangers';
import {loadFont as press} from '@remotion/google-fonts/PressStart2P';
import {loadFont as vt} from '@remotion/google-fonts/VT323';
import {loadFont as bricolage} from '@remotion/google-fonts/BricolageGrotesque';
import {loadFont as archivo} from '@remotion/google-fonts/ArchivoBlack';
import {loadFont as spaceMono} from '@remotion/google-fonts/SpaceMono';

const L = {subsets: ['latin' as const]};
export const artFonts = {
  hand: caveat('normal', {weights: ['600', '700'], ...L}).fontFamily, // quick handwriting (labels, notes)
  print: patrick('normal', {weights: ['400'], ...L}).fontFamily, // neat hand-lettering (bubbles, captions)
  round: gaegu('normal', {weights: ['700'], ...L}).fontFamily, // soft, cute hand-lettering
  comic: bangers('normal', {weights: ['400'], ...L}).fontFamily, // comic book lettering
  pixel: press('normal', {weights: ['400'], ...L}).fontFamily, // 8-bit game text
  vcr: vt('normal', {weights: ['400'], ...L}).fontFamily, // VHS on-screen display
  grotesk: bricolage('normal', {weights: ['800'], ...L}).fontFamily, // riso / zine headlines
  heavy: archivo('normal', {weights: ['400'], ...L}).fontFamily, // cut-out letters
  mono: spaceMono('normal', {weights: ['400', '700'], ...L}).fontFamily, // technical labels
};
