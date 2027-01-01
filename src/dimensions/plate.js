// How a thin plate with free edges really vibrates. Nothing here is drawn by hand.
// Square: Ritz' method with Legendre polynomials, the way Walther Ritz solved Chladni's figures in 1909. Round: the exact solution, in Bessel functions.
// Lengths are measured in half the width of the plate, and tones in the same unit for both, so the two can be given the same one.
const NU = .3

// Legendre polynomials and their first two slopes at x, normalised
function legendre(n, x) { const p = [1, x], d = [0, 1], e = [0, 0]; for (let k = 2; k <= n; k++) { p[k] = ((2 * k - 1) * x * p[k - 1] - (k - 1) * p[k - 2]) / k; d[k] = d[k - 2] + (2 * k - 1) * p[k - 1]; e[k] = e[k - 2] + (2 * k - 1) * d[k - 1] } return [p, d, e].map(a => a.map((v, k) => v * Math.sqrt(k + .5))) }
function gaussLegendre(n) { const out = []; for (let i = 0; i < n; i++) { let x = Math.cos(Math.PI * (i + .75) / (n + .5)), d; for (let q = 0; q < 50; q++) { let a = 1, b = x; for (let k = 2; k <= n; k++) [a, b] = [b, ((2 * k - 1) * x * b - (k - 1) * a) / k]; d = n * (x * b - a) / (x * x - 1); const s = b / d; x -= s; if (Math.abs(s) < 1e-15) break } out.push([x, 2 / ((1 - x * x) * d * d)]) } return out }
function jacobi(M) { // eigenvalues and eigenvectors of a symmetric matrix
  const n = M.length, A = M.map(r => [...r]), E = A.map((_, i) => A.map((_, j) => +(i === j)))
  for (let sweep = 0; sweep < 40; sweep++) { let off = 0; for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { off += A[p][q] ** 2; if (Math.abs(A[p][q]) < 1e-13) continue; const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.hypot(th, 1)), c = 1 / Math.hypot(t, 1), s = t * c; for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b } for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b } for (let k = 0; k < n; k++) { const a = E[k][p], b = E[k][q]; E[k][p] = c * a - s * b; E[k][q] = s * a + c * b } } if (off < 1e-16) break }
  return A.map((r, i) => ({ l: r[i], v: E.map(e => e[i]) })).sort((a, b) => a.l - b.l)
}
// odd: 0 for shapes that are even both ways, 1 for odd both ways. Gives [{ tone, at(x, y) -> [w, slope x, slope y] }]
export function square(odd, top = 13) {
  const deg = []; for (let k = odd; k <= top; k += 2) deg.push(k); const m = deg.length, Z = () => deg.map(() => deg.map(() => 0)), A2 = Z(), C = Z(), D = Z()
  for (const [x, w] of gaussLegendre(20)) { const [p, d, e] = legendre(top, x); deg.forEach((a, i) => deg.forEach((b, k) => { A2[i][k] += w * e[a] * e[b]; C[i][k] += w * e[a] * p[b]; D[i][k] += w * d[a] * d[b] })) }
  const K = []; for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const r = []; for (let k = 0; k < m; k++) for (let l = 0; l < m; l++) r.push((j === l ? A2[i][k] : 0) + (i === k ? A2[j][l] : 0) + NU * (C[i][k] * C[l][j] + C[k][i] * C[j][l]) + 2 * (1 - NU) * D[i][k] * D[j][l]); K.push(r) }
  return jacobi(K).filter(e => e.l > 1).map(e => ({ tone: Math.sqrt(e.l), at(x, y) { const [p, d] = legendre(top, x), [q, g] = legendre(top, y); let w = 0, a = 0, b = 0; for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const c = e.v[i * m + j], I = deg[i], J = deg[j]; w += c * p[I] * q[J]; a += c * d[I] * q[J]; b += c * p[I] * g[J] } return [w, a, b] } }))
}

const series = (n, x, s) => { let t = 1; for (let k = 1; k <= n; k++) t *= x / 2 / k; let r = t; for (let k = 1; k < 60; k++) { t *= s * x * x / 4 / k / (k + n); r += t } return r } // s = -1: J, s = 1: I
const J = (n, x) => n < 0 ? -series(1, x, -1) : series(n, x, -1), I = (n, x) => n < 0 ? series(1, x, 1) : series(n, x, 1)
const dJ = (n, x) => (J(n - 1, x) - J(n + 1, x)) / 2, dI = (n, x) => (I(n - 1, x) + I(n + 1, x)) / 2
export function round(n, upto = 12) { // all shapes with n lines through the middle
  const edge = (f, d, s, k) => { const w = f(n, k), g = k * d(n, k), lap = s * k * k * w, bend = lap - (1 - NU) * (g - n * n * w), pull = s * k * k * g - (1 - NU) * n * n * (g - w); return [bend, pull] } // what bends and what pulls at the rim must both be nothing
  const det = k => { const [a, b] = edge(J, dJ, -1, k), [c, d] = edge(I, dI, 1, k); return (a * d - b * c) / Math.exp(k) }
  const out = []; for (let k = .6; k < upto; k += .05) { let a = k, b = k + .05; if (det(a) * det(b) > 0) continue; for (let i = 0; i < 50; i++) { const c = (a + b) / 2; det(a) * det(c) <= 0 ? b = c : a = c } const c = -edge(J, dJ, -1, a)[0] / edge(I, dI, 1, a)[0]
    out.push({ n, tone: a * a, at(x, y) { const r = Math.max(Math.hypot(x, y), 1e-4), t = Math.atan2(y, x), w = J(n, a * r) + c * I(n, a * r), g = a * (dJ(n, a * r) + c * dI(n, a * r)), C = Math.cos(n * t), s = Math.sin(n * t); return [w * C, g * C * x / r + n * w * s * y / (r * r), g * C * y / r - n * w * s * x / (r * r)] } }) }
  return out
}
