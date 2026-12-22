// WN-7 the expected points (tools/grid-ep.mjs: 240 games, 28267 plays, seed 1): for each down, the points
// the next score of the half is worth on average to the side with the ball, fitted from the league's plays as
// b0 + b1·(yl/100) + b2·(yl/100)² + b3·ln(togo) (yl: yards from its own goal). Plays a down: 11806, 9585, 6524, 352.
export const EP_FIT = [[0.939,5.412,0.676,-0.493],[0.519,5.014,1.153,-0.503],[-0.443,5.715,0.751,-0.503],[2.006,-6.24,10.09,-0.658]];
// (QBR's centre and scale: the league's passers' EPA a play over 40 games with this fit, 0.368, at 50; a game's spread,
// 0.49, from 50 to 75: so a passer's QBR says how he did against the league's own)
export const QBR_MU = 0.368, QBR_S = 0.446;
// WN-8 the win probability (tools/grid-wp.mjs: 240 games, 34344 states, seed 7): the chance the side with
// the ball wins, a logistic on [1, home, margin, ep, margin/√τ, ep/√τ], τ the minutes left + 1. KO_YL: where a
// kickoff's ball starts on average (2606 kickoffs).
export const WP_FIT = [-0.0407,-0.1814,-0.0605,-0.0092,1.1532,0.8404], KO_YL = 28;
