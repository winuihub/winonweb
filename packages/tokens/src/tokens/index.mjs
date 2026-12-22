import color from './color.mjs';
import typography from './typography.mjs';
import shape from './shape.mjs';
import elevation from './elevation.mjs';
import motion from './motion.mjs';
import spacing from './spacing.mjs';
import materials from './materials.mjs';
import control from './control.mjs';

/** Output order of the token groups (also the order of sections in tokens.css). */
export default [...color, ...materials, ...typography, ...shape, ...elevation, ...motion, ...spacing, ...control];
