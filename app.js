const framesEl = document.getElementById("frames");
const streamEl = document.getElementById("stream");
const randomBtn = document.getElementById("random");
const runBtn = document.getElementById("run");
const summaryEl = document.getElementById("summary");
const fifoEl = document.getElementById("fifo");
const lruEl = document.getElementById("lru");
const optEl = document.getElementById("opt");

randomBtn.addEventListener("click", () => {
  const len = 14 + Math.floor(Math.random() * 10);
  const maxPage = 8 + Math.floor(Math.random() * 6);
  const arr = [];
  for (let i = 0; i < len; i += 1) {
    arr.push(Math.floor(Math.random() * maxPage));
  }
  streamEl.value = arr.join(" ");
  run();
});

runBtn.addEventListener("click", run);

function parseStream(text) {
  return text
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(Number)
    .filter((n) => Number.isFinite(n) && n >= 0);
}

function simulateFIFO(pages, frameCount) {
  const frames = [];
  let ptr = 0;
  const rows = [];
  let faults = 0;

  for (let i = 0; i < pages.length; i += 1) {
    const page = pages[i];
    let hit = frames.includes(page);

    if (!hit) {
      faults += 1;
      if (frames.length < frameCount) {
        frames.push(page);
      } else {
        frames[ptr] = page;
        ptr = (ptr + 1) % frameCount;
      }
    }

    rows.push({ page, hit, frames: frames.slice() });
  }

  return { rows, faults, hits: pages.length - faults };
}

function simulateLRU(pages, frameCount) {
  const frames = [];
  const lastUsed = new Map();
  const rows = [];
  let faults = 0;

  for (let i = 0; i < pages.length; i += 1) {
    const page = pages[i];
    const hit = frames.includes(page);

    if (!hit) {
      faults += 1;
      if (frames.length < frameCount) {
        frames.push(page);
      } else {
        let victim = frames[0];
        let minTime = Infinity;
        for (const f of frames) {
          const t = lastUsed.has(f) ? lastUsed.get(f) : -1;
          if (t < minTime) {
            minTime = t;
            victim = f;
          }
        }
        frames[frames.indexOf(victim)] = page;
      }
    }

    lastUsed.set(page, i);
    rows.push({ page, hit, frames: frames.slice() });
  }

  return { rows, faults, hits: pages.length - faults };
}

function simulateOPT(pages, frameCount) {
  const frames = [];
  const rows = [];
  let faults = 0;

  for (let i = 0; i < pages.length; i += 1) {
    const page = pages[i];
    const hit = frames.includes(page);

    if (!hit) {
      faults += 1;
      if (frames.length < frameCount) {
        frames.push(page);
      } else {
        let victim = frames[0];
        let farthest = -1;

        for (const f of frames) {
          let nextUse = Infinity;
          for (let j = i + 1; j < pages.length; j += 1) {
            if (pages[j] === f) {
              nextUse = j;
              break;
            }
          }

          if (nextUse > farthest) {
            farthest = nextUse;
            victim = f;
          }
        }

        frames[frames.indexOf(victim)] = page;
      }
    }

    rows.push({ page, hit, frames: frames.slice() });
  }

  return { rows, faults, hits: pages.length - faults };
}

function renderTable(target, result, frameCount) {
  let html = "<table><thead><tr><th>t</th><th>page</th><th>state</th>";
  for (let i = 0; i < frameCount; i += 1) {
    html += `<th>F${i + 1}</th>`;
  }
  html += "</tr></thead><tbody>";

  result.rows.forEach((row, i) => {
    html += `<tr class="${row.hit ? "hit" : "fault"}">`;
    html += `<td>${i}</td><td>${row.page}</td><td>${row.hit ? "HIT" : "FAULT"}</td>`;
    for (let f = 0; f < frameCount; f += 1) {
      html += `<td>${row.frames[f] ?? "-"}</td>`;
    }
    html += "</tr>";
  });

  html += "</tbody></table>";
  target.innerHTML = html;
}

function run() {
  const frameCount = clamp(Number(framesEl.value), 2, 12, 4);
  const pages = parseStream(streamEl.value);

  if (!pages.length) {
    summaryEl.textContent = "Enter at least one valid page number.";
    fifoEl.innerHTML = "";
    lruEl.innerHTML = "";
    optEl.innerHTML = "";
    return;
  }

  const fifo = simulateFIFO(pages, frameCount);
  const lru = simulateLRU(pages, frameCount);
  const opt = simulateOPT(pages, frameCount);

  renderTable(fifoEl, fifo, frameCount);
  renderTable(lruEl, lru, frameCount);
  renderTable(optEl, opt, frameCount);

  summaryEl.textContent =
    `Length=${pages.length}, Frames=${frameCount} | `
    + `FIFO faults=${fifo.faults}, LRU faults=${lru.faults}, OPT faults=${opt.faults}`;
}

function clamp(value, min, max, fallback) {
  if (!Number.isFinite(value)) return fallback;
  if (value < min) return min;
  if (value > max) return max;
  return Math.floor(value);
}

run();
