const CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vR_-FWAjsmNiY8-l5iMZ7xCbaOETkcNs9WPIsRjsgD1txA639lA7fl9HwK_fuCcDzd6nxpksezi77ky/pub?output=csv";

async function fetchCards() {
  const res = await fetch(CSV_URL);
  const text = await res.text();
  const rows = parseCSV(text);

  // Skip header row, columns: Timestamp, Name, DriveLink, Message
  return rows.slice(1)
    .filter(r => r.length >= 4 && r[2])
    .map(r => ({
      name: r[1].trim(),
      image: driveToImageUrl(r[2].trim()),
      text: r[3].trim(),
    }));
}

function driveToImageUrl(url) {
  const match = url.match(/id=([a-zA-Z0-9_-]+)/);
  if (match) return `https://lh3.googleusercontent.com/d/${match[1]}`;
  return url;
}

// Simple CSV parser that handles quoted fields with commas/newlines
function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = "";
      } else if (ch === '\n' || (ch === '\r' && text[i + 1] === '\n')) {
        row.push(field);
        field = "";
        rows.push(row);
        row = [];
        if (ch === '\r') i++;
      } else {
        field += ch;
      }
    }
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function layoutCollage(cards) {
  const collage = document.getElementById("collage");
  collage.innerHTML = "";

  const total = cards.length;
  const cols = Math.min(5, Math.max(2, Math.round(Math.sqrt(total))));
  const fullRows = Math.floor(total / cols);
  const remainder = total % cols;
  let idx = 0;

  for (let r = 0; r < fullRows; r++) {
    for (let c = 0; c < cols; c++) {
      collage.appendChild(createCard(cards[idx], 100 / cols, cols));
      idx++;
    }
  }
  if (remainder > 0) {
    for (let c = 0; c < remainder; c++) {
      collage.appendChild(createCard(cards[idx], 100 / remainder, cols));
      idx++;
    }
  }
}

function createCard({ name, image, text }, widthPercent, cols) {
  const card = document.createElement("div");
  card.className = "card";
  card.style.width = widthPercent + "%";
  card.style.height = (100 / cols) + "vw";
  card.innerHTML = `
    <div class="card-inner">
      <div class="card-front"><img src="${image}" alt="Photo from ${name}"></div>
      <div class="card-back">
        <div>
          <p class="card-name">— ${name}</p>
          <p>${text}</p>
        </div>
      </div>
    </div>`;
  card.addEventListener("click", () => card.classList.toggle("flipped"));
  return card;
}

fetchCards().then(layoutCollage);
