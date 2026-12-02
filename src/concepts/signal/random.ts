// mulberry32: a tiny seeded PRNG, so generated shapes are identical on server and client.
export function mulberry32(seed: number) {
  let t = seed;
  return () => {
    let e = Math.imul((t = (t + 0x6d2b79f5) | 0) ^ (t >>> 15), 1 | t);
    return (((e = (e + Math.imul(e ^ (e >>> 7), 61 | e)) ^ e) ^ (e >>> 14)) >>> 0) / 0x100000000;
  };
}
