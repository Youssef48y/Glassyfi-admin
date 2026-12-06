/**
 * Fast in-browser CIE-LAB top-seeded Skyline / Horizon flood segmentation.
 * Designed for mountain, desert, city-ridge, sunset, aurora, and cloudy-sky wallpapers
 * where general AI subject models may miss distant ridges or background peaks.
 */

function srgbChannelToLinear(c) {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

// Precomputed 256-entry sRGB -> linear LUT for speed
const LINEAR_LUT = new Float32Array(256);
for (let i = 0; i < 256; i += 1) {
  LINEAR_LUT[i] = srgbChannelToLinear(i);
}

function labF(t) {
  return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
}

/**
 * Converts RGBA Uint8ClampedArray into parallel Float32Arrays of CIE-LAB (L*, a*, b*)
 * using D65 illuminant.
 */
export function rgbaToLabArrays(rgba, pixelCount) {
  const L = new Float32Array(pixelCount);
  const A = new Float32Array(pixelCount);
  const B = new Float32Array(pixelCount);

  for (let i = 0; i < pixelCount; i += 1) {
    const off = i * 4;
    const r = LINEAR_LUT[rgba[off]];
    const g = LINEAR_LUT[rgba[off + 1]];
    const b = LINEAR_LUT[rgba[off + 2]];

    // Linear sRGB -> XYZ (D65, normalized by white point)
    const x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047;
    const y = r * 0.2126729 + g * 0.7151522 + b * 0.072175;
    const z = (r * 0.0193339 + g * 0.119192 + b * 0.9503041) / 1.08883;

    const fx = labF(x);
    const fy = labF(y);
    const fz = labF(z);

    L[i] = 116 * fy - 16;
    A[i] = 500 * (fx - fy);
    B[i] = 200 * (fy - fz);
  }

  return { L, A, B };
}

function medianOf(values) {
  if (values.length === 0) return 0;
  const sorted = Float32Array.from(values).sort();
  const mid = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) * 0.5;
}

/**
 * Runs a fast top-seeded CIE-LAB sky/horizon flood-fill that treats bright neutral
 * white clouds as sky while stopping at mountain/architecture edges.
 *
 * Returns a Uint8Array of length width * height representing FOREGROUND alpha:
 *   0   = sky / background (transparent, behind depth clock)
 *   255 = foreground subject / mountains (opaque, covers depth clock)
 *   1..254 = anti-aliased edge feather
 */
export function computeSkylineForegroundAlpha(
  rgba,
  width,
  height,
  {
    sensitivity = 30, // 10..65 (higher = more aggressive sky removal)
    ignoreWhiteClouds = true,
    maxSkyRatio = 0.85,
    featherRadius = 1,
  } = {},
) {
  const total = width * height;
  if (total === 0) {
    return { alpha: new Uint8Array(0), foregroundRatio: 0 };
  }

  const sens = Math.max(8, Math.min(70, Number(sensitivity) || 30));
  const { L, A, B } = rgbaToLabArrays(rgba, total);

  // Local luminance gradient magnitude (fast central differences) to catch crisp ridges
  const grad = new Float32Array(total);
  for (let y = 1; y < height - 1; y += 1) {
    const row = y * width;
    for (let x = 1; x < width - 1; x += 1) {
      const idx = row + x;
      const gxL = (L[idx + 1] - L[idx - 1]) * 0.5;
      const gyL = (L[idx + width] - L[idx - width]) * 0.5;
      const gxA = (A[idx + 1] - A[idx - 1]) * 0.5;
      const gyA = (A[idx + width] - A[idx - width]) * 0.5;
      const gxB = (B[idx + 1] - B[idx - 1]) * 0.5;
      const gyB = (B[idx + width] - B[idx - width]) * 0.5;
      grad[idx] = Math.sqrt(
        gxL * gxL + gyL * gyL + 0.65 * (gxA * gxA + gyA * gyA + gxB * gxB + gyB * gyB),
      );
    }
  }

  // Build horizontal sky reference bins from top ~3% rows so sunset/aurora gradients are respected
  const numBins = Math.max(4, Math.min(12, Math.floor(width / 48) || 4));
  const topSampleRows = Math.max(2, Math.min(8, Math.floor(height * 0.025)));
  const binL = new Float32Array(numBins);
  const binA = new Float32Array(numBins);
  const binB = new Float32Array(numBins);

  const allTopL = [];
  const allTopA = [];
  const allTopB = [];

  for (let b = 0; b < numBins; b += 1) {
    const xStart = Math.floor((b * width) / numBins);
    const xEnd = Math.floor(((b + 1) * width) / numBins);
    const ls = [];
    const as = [];
    const bs = [];
    for (let y = 0; y < topSampleRows; y += 1) {
      const row = y * width;
      for (let x = xStart; x < xEnd; x += 1) {
        const idx = row + x;
        ls.push(L[idx]);
        as.push(A[idx]);
        bs.push(B[idx]);
        allTopL.push(L[idx]);
        allTopA.push(A[idx]);
        allTopB.push(B[idx]);
      }
    }
    binL[b] = medianOf(ls);
    binA[b] = medianOf(as);
    binB[b] = medianOf(bs);
  }

  const globalTopL = medianOf(allTopL);
  const globalTopA = medianOf(allTopA);
  const globalTopB = medianOf(allTopB);
  const isNightSky = globalTopL < 26;

  // Thresholds calibrated to CIE-LAB units from sensitivity (default 30)
  const stepLimit = 3.2 + sens * 0.16; // ~8.0 at sens=30
  const edgeBarrier = 6.0 + sens * 0.28; // ~14.4 at sens=30
  const refLimit = 18 + sens * 0.95; // ~46.5 at sens=30
  const cloudStepLimit = 9.0 + sens * 0.42; // relaxed entry/exit into bright neutral clouds
  const maxSkyY = Math.max(2, Math.min(height - 1, Math.floor(height * maxSkyRatio)));

  // isSky: 0 = unvisited/foreground, 1 = clear sky, 2 = bright white cloud inside sky
  const isSky = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const isBrightWhiteCloud = (idx) => {
    if (!ignoreWhiteClouds) return false;
    const l = L[idx];
    const chroma = Math.hypot(A[idx], B[idx]);
    // Bright neutral white/soft-gray clouds (avoid warm dark/saturated terrain)
    if (isNightSky) {
      return l >= 48 && l <= 96 && chroma <= 12;
    }
    return l >= 72 && chroma <= 18;
  };

  // Seed top row (y = 0), skipping strong outlier foreground intrusions if a tall spire hits top edge
  const seedOutlierLimit = Math.max(38, refLimit * 1.15);
  let seedCount = 0;
  for (let x = 0; x < width; x += 1) {
    const idx = x;
    const dGlobal = Math.hypot(
      L[idx] - globalTopL,
      A[idx] - globalTopA,
      B[idx] - globalTopB,
    );
    const cloud = isBrightWhiteCloud(idx);
    if (dGlobal <= seedOutlierLimit || cloud) {
      isSky[idx] = cloud ? 2 : 1;
      queue[qTail++] = idx;
      seedCount += 1;
    }
  }
  // Safety fallback if entire top row was high-contrast: seed all y=0 pixels
  if (seedCount === 0) {
    for (let x = 0; x < width; x += 1) {
      isSky[x] = isBrightWhiteCloud(x) ? 2 : 1;
      queue[qTail++] = x;
    }
  }

  // BFS flood-fill (4-connected prevents leaking diagonally across thin 1px ridge lines)
  while (qHead < qTail) {
    const p = queue[qHead++];
    const px = p % width;
    const py = (p - px) / width;
    const pState = isSky[p];
    const pL = L[p];
    const pA = A[p];
    const pB = B[p];

    // Check 4 neighbors: left, right, up, down
    for (let dir = 0; dir < 4; dir += 1) {
      let nx = px;
      let ny = py;
      if (dir === 0) nx -= 1;
      else if (dir === 1) nx += 1;
      else if (dir === 2) ny -= 1;
      else ny += 1;

      if (nx < 0 || nx >= width || ny < 0 || ny > maxSkyY) continue;
      const n = ny * width + nx;
      if (isSky[n] !== 0) continue;

      const nL = L[n];
      const nA = A[n];
      const nB = B[n];
      const dL = nL - pL;
      const dA = nA - pA;
      const dB = nB - pB;
      const dStep = Math.sqrt(dL * dL + dA * dA + dB * dB);

      const binIdx = Math.min(numBins - 1, Math.floor((nx * numBins) / width));
      const rL = binL[binIdx];
      const rA = binA[binIdx];
      const rB = binB[binIdx];
      // Atmospheric horizon haze tends to brighten/desaturate day sky smoothly,
      // while mountain ridges drop sharply in lightness relative to sky.
      const drL = nL - rL;
      const drA = nA - rA;
      const drB = nB - rB;
      const weightedRefDist =
        !isNightSky && drL > 0
          ? Math.sqrt(drL * drL * 0.45 + drA * drA + drB * drB)
          : Math.sqrt(drL * drL * 1.15 + drA * drA + drB * drB);

      const nGrad = grad[n];
      const nIsCloud = isBrightWhiteCloud(n);

      let accept = 0;

      if (nIsCloud) {
        // Ignore bright white clouds inside the sky: allow crossing soft-to-moderate sky->cloud edges
        // when the cloud is at least roughly as bright as the local sky (not stepping down into dark rock).
        const cloudHeightOk = ny <= Math.floor(height * Math.min(maxSkyRatio, 0.72));
        const brighterOrClose = isNightSky ? nL >= pL - 6 : nL >= Math.min(pL, rL) - 12;
        if (cloudHeightOk && brighterOrClose && dStep <= cloudStepLimit) {
          accept = 2;
        }
      }

      if (!accept && pState === 2) {
        // Exiting a bright white cloud back into clear sky matching the top sky bin
        if (weightedRefDist <= refLimit * 0.88 && dStep <= cloudStepLimit) {
          accept = 1;
        } else if (dStep <= stepLimit && nGrad <= edgeBarrier && weightedRefDist <= refLimit) {
          accept = 1;
        }
      } else if (!accept) {
        // Standard sky-to-sky expansion: check direct forward step dStep and drift from top sky bin.
        // When n closely matches both p and the local top-sky reference, don't stop 1px early due to
        // a central-difference gradient leaking from an adjacent sharp cloud or mountain edge.
        const closeToSkyRef = weightedRefDist <= refLimit * 0.55 && dStep <= stepLimit * 0.65;
        if (closeToSkyRef || (dStep <= stepLimit && nGrad <= edgeBarrier && weightedRefDist <= refLimit)) {
          accept = 1;
        } else if (
          // Allow slight horizon gradient shifts (e.g. golden sunset band) when pixel-to-pixel is very smooth
          dStep <= stepLimit * 0.48 &&
          nGrad <= edgeBarrier * 0.55 &&
          weightedRefDist <= refLimit * 1.45 &&
          (!isNightSky ? nL >= 24 : nL <= 48)
        ) {
          accept = 1;
        }
      }

      if (accept) {
        isSky[n] = accept;
        queue[qTail++] = n;
      }
    }
  }

  // Secondary pass: absorb bright neutral cumulus clouds with crisp sky edges
  // (large deltaE vs deep blue sky) without eating sunlit snow-capped peaks anchored to dark rock.
  if (ignoreWhiteClouds) {
    const cloudSeen = new Uint8Array(total);
    const compBuf = new Int32Array(total);
    const cloudMaxY = Math.floor(height * Math.min(maxSkyRatio, 0.75));
    const isCrispCloudPixel = (idx) => {
      const l = L[idx];
      const chroma = Math.hypot(A[idx], B[idx]);
      return isNightSky ? l >= 54 && l <= 98 && chroma <= 11 : l >= 76 && chroma <= 17;
    };

    for (let y = 0; y <= cloudMaxY; y += 1) {
      const row = y * width;
      for (let x = 0; x < width; x += 1) {
        const start = row + x;
        if (isSky[start] !== 0 || cloudSeen[start] || !isCrispCloudPixel(start)) continue;

        let cHead = 0;
        let cTail = 0;
        let skyBorder = 0;
        let fgBorder = 0;
        let touchesBottomZone = false;

        cloudSeen[start] = 1;
        compBuf[cTail++] = start;

        while (cHead < cTail) {
          const p = compBuf[cHead++];
          const px = p % width;
          const py = (p - px) / width;
          if (py >= cloudMaxY) touchesBottomZone = true;

          for (let dir = 0; dir < 4; dir += 1) {
            let nx = px;
            let ny = py;
            if (dir === 0) nx -= 1;
            else if (dir === 1) nx += 1;
            else if (dir === 2) ny -= 1;
            else ny += 1;
            if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
            const n = ny * width + nx;
            if (isSky[n] !== 0) {
              skyBorder += 1;
            } else if (!cloudSeen[n] && ny <= cloudMaxY && isCrispCloudPixel(n)) {
              cloudSeen[n] = 1;
              compBuf[cTail++] = n;
            } else if (!cloudSeen[n]) {
              fgBorder += 1;
            }
          }
        }

        const totalBorder = skyBorder + fgBorder;
        // Floating clouds are bounded almost entirely by sky (>= 82%); snow caps sit atop wide rock bases
        if (!touchesBottomZone && totalBorder > 0 && skyBorder / totalBorder >= 0.82) {
          for (let i = 0; i < cTail; i += 1) {
            isSky[compBuf[i]] = 2;
          }
        }
      }
    }
  }

  // Convert to binary foreground mask (1 = foreground, 0 = sky)
  const fg = new Uint8Array(total);
  for (let i = 0; i < total; i += 1) {
    fg[i] = isSky[i] === 0 ? 1 : 0;
  }

  // Remove tiny isolated 1-2px noise islands via single 3x3 majority smoothing pass
  const cleaned = new Uint8Array(total);
  for (let y = 0; y < height; y += 1) {
    const row = y * width;
    for (let x = 0; x < width; x += 1) {
      const idx = row + x;
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        cleaned[idx] = fg[idx];
        continue;
      }
      const sum =
        fg[idx - width - 1] +
        fg[idx - width] +
        fg[idx - width + 1] +
        fg[idx - 1] +
        fg[idx] +
        fg[idx + 1] +
        fg[idx + width - 1] +
        fg[idx + width] +
        fg[idx + width + 1];
      cleaned[idx] = sum >= 5 ? 1 : 0;
    }
  }

  // Optional 1-2px box feather ONLY along boundary pixels so mountain ridges are anti-aliased
  const alpha = new Uint8Array(total);
  const r = Math.max(0, Math.min(3, Math.floor(featherRadius)));
  let fgSum = 0;

  if (r === 0) {
    for (let i = 0; i < total; i += 1) {
      const v = cleaned[i] ? 255 : 0;
      alpha[i] = v;
      fgSum += cleaned[i];
    }
  } else {
    for (let y = 0; y < height; y += 1) {
      const row = y * width;
      for (let x = 0; x < width; x += 1) {
        const idx = row + x;
        const center = cleaned[idx];
        // Fast check: interior pixels stay pure 0 or 255
        const isEdge =
          (x > 0 && cleaned[idx - 1] !== center) ||
          (x < width - 1 && cleaned[idx + 1] !== center) ||
          (y > 0 && cleaned[idx - width] !== center) ||
          (y < height - 1 && cleaned[idx + width] !== center);

        if (!isEdge) {
          alpha[idx] = center ? 255 : 0;
          fgSum += center;
          continue;
        }

        let acc = 0;
        let cnt = 0;
        const y0 = Math.max(0, y - r);
        const y1 = Math.min(height - 1, y + r);
        const x0 = Math.max(0, x - r);
        const x1 = Math.min(width - 1, x + r);
        for (let yy = y0; yy <= y1; yy += 1) {
          const rr = yy * width;
          for (let xx = x0; xx <= x1; xx += 1) {
            acc += cleaned[rr + xx];
            cnt += 1;
          }
        }
        const v = Math.round((acc / cnt) * 255);
        alpha[idx] = v;
        fgSum += v / 255;
      }
    }
  }

  return {
    alpha,
    foregroundRatio: fgSum / total,
  };
}
