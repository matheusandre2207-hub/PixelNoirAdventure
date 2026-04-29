const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Global weather variables
const dayDuration = 300000; // 5 minutes for a full day-night cycle
let startTime = performance.now();
let dayProgress = 0; // 0 to 1, representing progress through the day

let sunX = -100, sunY = -100, moonX = -100, moonY = -100;
let currentSkyColor = '#87CEEB';
let currentSunMoonColor = '#FFEB3B';
let ambientBrightness = 1;
const currentSunMoonRadius = 30;

// Global variables for current user and password
// Estados do Sistema de Menus
let gameState = 'menu'; // menu, playing
let currentUser = null;
let currentPass = null;
let playerCustomization = {
    height: 'medium',
    gender: 'male', // 'male' ou 'female'
    skinColor: '#C2D9C2',
    shirtColor: '#7A9BA3',
    pantsColor: '#5B6D8A',
    hairColor: '#8A5A71',
    hairType: 'hair-short'
};

let player; // Declaração global para visibilidade

let inventory = Array(16).fill(null);
let isInventoryOpen = false;
let currentInventoryTab = 'items'; // 'items' ou 'craft'

// Opções de Cores
const skinColors = ['#C2D9C2', '#D2B48C', '#8D5524', '#C68642', '#E0AC69', '#F1C27D', '#FFDBAC', '#4B2511', '#3C2E28', '#EBD3C5'];
const shirtColors = ['#7A9BA3', '#FF5722', '#4CAF50', '#2196F3', '#9C27B0', '#FFEB3B', '#795548', '#607D8B', '#E91E63', '#FFFFFF'];
const pantsColors = ['#5B6D8A', '#333333', '#4E342E', '#2E7D32', '#1565C0', '#455A64', '#000000', '#546E7A', '#D84315', '#37474F'];
const hairColors = ['#8A5A71', '#4B2511', '#000000', '#FFFFFF', '#FFD700', '#FF4500', '#808080', '#A52A2A', '#DEB887', '#556B2F'];
const dressColors = ['#E84393', '#FF69B4', '#FFB6D9', '#9C27B0', '#FFC0CB', '#FF1493', '#DA70D6', '#FF8C00', '#FFD700', '#FF6347', '#FFFFFF', '#4CAF50'];
const zombieSkinColors = ['#4CAF50', '#81C784', '#2E7D32', '#1B5E20', '#A5D6A7', '#388E3C'];
const dressPatterns = ['solid', 'flowers', 'dots', 'stripes'];

const maleHairs = [
    'hair-short', 'hair-bald', 'hair-mohawk', 'hair-spike', 'hair-bowl', 'hair-messy', 'hair-afro', 'hair-side', 'hair-flat', 'hair-military',
    'hair-undercut', 'hair-pompadour', 'hair-slicked', 'hair-surfer', 'hair-dreads', 'hair-topknot', 'hair-buzz', 'hair-shaggy', 'hair-mullet', 'hair-monk'
];
const femaleHairs = [
    'hair-shoulder', 'hair-bun', 'hair-ponytail', 'hair-long', 'hair-braids', 'hair-pigtails', 'hair-bob', 'hair-curly', 'hair-waves', 'hair-ribbon',
    'hair-pixie', 'hair-fringe', 'hair-beehive', 'hair-side-braid', 'hair-double-bun', 'hair-half-up', 'hair-asymmetric', 'hair-mohawk-f', 'hair-crown-braid', 'hair-bald-f'
];

window.switchScreen = function(screenId) {
    document.querySelectorAll('.menu-screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
    if(screenId === 'screen-avatar') updatePreview();
}

function updatePreview() {
    const preview = document.getElementById('avatar-render');
    const h = playerCustomization.height === 'low' ? {t:6, l:6} : (playerCustomization.height === 'high' ? {t:10, l:10} : {t:8, l:8});
    
    preview.style.setProperty('--color-skin', playerCustomization.skinColor);
    preview.style.setProperty('--color-hair', playerCustomization.hairColor);
    preview.style.setProperty('--h-torso', h.t);
    preview.style.setProperty('--h-legs', h.l);
    preview.style.setProperty('--h-arms', h.t + 2);
    
    // Determina se é vestido ou camiseta/calça
    const gender = playerCustomization.gender || 'male';
    if (gender === 'female') {
        preview.style.setProperty('--color-dress', playerCustomization.shirtColor);
    } else {
        preview.style.setProperty('--color-shirt', playerCustomization.shirtColor);
        preview.style.setProperty('--color-pants', playerCustomization.pantsColor);
    }
    
    // Atualiza o cabelo via CSS no Preview
    const hairEl = preview.querySelector('.hair');
    if (hairEl) hairEl.className = 'hair ' + (playerCustomization.hairType || 'hair-short');
    
    // Aplica classe de gênero
    preview.classList.remove('male', 'female');
    preview.classList.add(gender);
    
    // Se é mulher, aplica padrão do vestido
    if (gender === 'female') {
        preview.classList.remove('solid', 'flowers', 'dots', 'stripes');
        preview.classList.add(playerCustomization.dressPattern || 'solid');
    }
}

window.saveAccount = function(silent = false) {
    const user = document.getElementById('acc-user').value || currentUser;
    const pass = document.getElementById('acc-pass').value || currentPass;
    if(!user || !pass || !player) {
        if (!silent) alert("Preencha tudo ou aguarde o jogo carregar!");
        return;
    }
    
    const data = {
        pass: pass,
        custom: playerCustomization,
        progress: { 
            scroll: scrollOffset, 
            hp: player.health, 
            inventory: inventory,
            equippedItem: player.equippedItem, // Salva o item equipado do player
            world: {
                scenery: sceneryItems.map(s => ({
                    worldX: s.worldX,
                    type: s.type,
                    isCut: s.isCut,
                    options: s.options
                })),
                npcs: npcs.map(n => ({
                    worldX: n.worldX,
                    homeX: n.homeX,
                    isInside: n.isInside,
                    health: n.health,
                    isDead: n.isDead,
                    deathTime: n.deathTime,
                    behavior: n.behavior,
                    equippedItem: n.equippedItem, // Salva o item equipado do NPC
                    visuals: { 
                        colors: n.colors, 
                        hTorso: n.hTorso, 
                        hLegs: n.hLegs, 
                        hairType: n.hairType,
                        gender: n.gender,
                        dressColor: n.dressColor,
                        dressPattern: n.dressPattern
                    }
                }))
            }
        }
    };
    if (window.GameDB) window.GameDB.save(user, data);
    currentUser = user;
    currentPass = pass;
    if (!silent) alert("Conta salva/registrada!");
}

window.loadAccount = function() {
    const user = document.getElementById('acc-user').value;
    const pass = document.getElementById('acc-pass').value;
    return doAccountLoad(user, pass, false);
}

function doAccountLoad(user, pass, silent = false) {
    if (!user || !pass) {
        if (!silent) alert("Preencha usuário e senha!");
        return false;
    }
    if (!window.GameDB) {
        if (!silent) alert("Sistema de banco de dados não carregado.");
        return false;
    }
    const data = window.GameDB.load(user);
    
    if(data) {
        if(data.pass === pass) {
            Object.assign(playerCustomization, data.custom); // Atualiza o objeto existente sem perder a referência
            scrollOffset = data.progress.scroll;
            player.health = data.progress.hp;
            inventory = data.progress.inventory || Array(16).fill(null);
            player.equippedItem = data.progress.equippedItem || null; // Carrega o item equipado do player
            
            if (data.progress.world) {
                restoreWorld(data.progress.world);
            }

            // Resetar estado de morte caso o HP carregado seja > 0
            if (player.health > 0) {
                player.isDead = false;
                document.body.classList.remove('game-over-active');
                document.getElementById('death-screen').style.display = 'none';
            }

            currentUser = user;
            currentPass = pass;
            localStorage.setItem('lastLoggedInUser', user); // Persist user for auto-login
            localStorage.setItem('lastLoggedInPass', pass); // Persist pass for auto-login
            updateHealthUI(player.health);
            syncMenuWithData(); // Nova função para atualizar os selects
            updatePreview();    // Atualiza o bonequinho no menu de avatar
            if (player) player.applyCustomization(playerCustomization); // Aplica visual ao jogador imediatamente
            updateInventoryUI();
            if (!silent) alert("Bem vindo de volta, " + user);
            updateMainMenuButtons(); // Update menu after successful login
            return true; // Indicate success
        } else {
            if (!silent) alert("Senha incorreta!");
            return false;
        }
    } else {
        if (!silent) alert("Usuário não encontrado!");
        return false;
    }
}

window.logout = function() {
    currentUser = null;
    currentPass = null;
    localStorage.removeItem('lastLoggedInUser');
    localStorage.removeItem('lastLoggedInPass');

    // Reset player and game state to defaults
    Object.assign(playerCustomization, {
        height: 'medium',
        gender: 'male',
        skinColor: '#C2D9C2',
        shirtColor: '#7A9BA3',
        pantsColor: '#5B6D8A',
        hairColor: '#8A5A71',
        hairType: 'hair-short',
        dressColor: undefined,
        dressPattern: undefined
    });
    inventory = Array(16).fill(null);
    scrollOffset = 0;
    player.reset(); // Reset player visual and stats
    
    // Regenerate world to a default state
    sceneryItems.length = 0;
    npcs.forEach(n => n.element.remove());
    npcs.length = 0;
    generateInitialWorld();

    updateHealthUI(player.health);
    syncMenuWithData();
    updatePreview();
    updateInventoryUI();
    updateMainMenuButtons(); // Update menu after logout
    switchScreen('screen-main');
    alert("Você foi desconectado.");
}

function restoreWorld(worldData) {
    // Limpa o mundo atual (DOM e Arrays)
    sceneryItems.length = 0;
    npcs.forEach(n => n.element.remove());
    npcs.length = 0;

    // Reconstrói cenário (incluindo estado das árvores)
    worldData.scenery.forEach(s => {
        const item = new Scenery(s.worldX, s.type, s.options);
        item.isCut = s.isCut;
        sceneryItems.push(item);
    });

    // Reconstrói NPCs com atributos visuais salvos
    worldData.npcs.forEach(n => npcs.push(new NPC(n.worldX, n.homeX, n)));
}

// Função para gerar padrões de vestido em SVG
function getDressPatternSVG(pattern, color) {
    const baseColor = color;
    const darkColor = '#000000';
    
    switch(pattern) {
        case 'flowers':
            // Padrão floral simples
            return `<svg width="16" height="16" xmlns="http://www.w3.org/2000/svg">
                <circle cx="4" cy="4" r="1" fill="${baseColor}"/>
                <circle cx="12" cy="8" r="1" fill="${baseColor}"/>
                <circle cx="8" cy="12" r="1" fill="${baseColor}"/>
                <circle cx="2" cy="14" r="0.5" fill="${darkColor}"/>
                <circle cx="14" cy="3" r="0.5" fill="${darkColor}"/>
            </svg>`;
        case 'dots':
            // Padrão de pontinhos
            return `<svg width="16" height="16" xmlns="http://www.w3.org/2000/svg">
                <circle cx="2" cy="2" r="0.5" fill="${darkColor}"/>
                <circle cx="6" cy="6" r="0.5" fill="${darkColor}"/>
                <circle cx="10" cy="4" r="0.5" fill="${darkColor}"/>
                <circle cx="4" cy="10" r="0.5" fill="${darkColor}"/>
                <circle cx="12" cy="12" r="0.5" fill="${darkColor}"/>
                <circle cx="8" cy="14" r="0.5" fill="${darkColor}"/>
            </svg>`;
        case 'stripes':
            // Padrão de listras verticais
            return `<svg width="16" height="16" xmlns="http://www.w3.org/2000/svg">
                <line x1="2" y1="0" x2="2" y2="16" stroke="${darkColor}" stroke-width="1"/>
                <line x1="6" y1="0" x2="6" y2="16" stroke="${darkColor}" stroke-width="1"/>
                <line x1="10" y1="0" x2="10" y2="16" stroke="${darkColor}" stroke-width="1"/>
                <line x1="14" y1="0" x2="14" y2="16" stroke="${darkColor}" stroke-width="1"/>
            </svg>`;
        default: // solid
            return '';
    }
}

// Função para traduzir nomes de cabelos em português
function getHairDisplayName(hairType) {
    const names = {
        'hair-short': 'Curto',
        'hair-shoulder': 'Por Cima do Ombro',
        'hair-bun': 'Coque',
        'hair-ponytail': 'Rabo de Cavalo'
    };
    return names[hairType] || hairType.replace('hair-', '');
}

function getDressPatternName(pattern) {
    const names = {
        'solid': 'Sólido',
        'flowers': 'Floral',
        'dots': 'Pontinhos',
        'stripes': 'Listras'
    };
    return names[pattern] || pattern;
}

// Sincroniza os selects do menu de avatar com os dados carregados
function syncMenuWithData() {
    const selHeight = document.getElementById('sel-height');
    const selHair = document.getElementById('sel-hair');
    const selGender = document.getElementById('sel-gender');
    if (selHeight) selHeight.value = playerCustomization.height;
    if (selHair) selHair.value = playerCustomization.hairType;
    if (selGender) selGender.value = playerCustomization.gender;
    updateGenderUI(); // Atualiza as opções de cores baseado no gênero
}

// Atualiza UI quando gênero muda
function updateGenderUI() {
    const gender = playerCustomization.gender;
    const pantsRow = document.getElementById('pants-color-row');
    const dressRow = document.getElementById('dress-options-row');
    const shirtLabel = document.getElementById('label-shirt-dress');
    const selHair = document.getElementById('sel-hair');

    if (gender === 'female') {
        if (pantsRow) pantsRow.style.display = 'none';
        if (dressRow) dressRow.style.display = 'flex';
        if (shirtLabel) shirtLabel.innerText = 'Cores (Pele, Vestido, Cabelo)';

        // Filtra cabelos femininos no menu
        if (selHair) {
            selHair.innerHTML = `
                ${femaleHairs.map(h => `<option value="${h}">${getHairDisplayName(h)}</option>`).join('')}
            `;
            selHair.value = playerCustomization.hairType;
        }
    } else {
        if (pantsRow) pantsRow.style.display = 'block';
        if (dressRow) dressRow.style.display = 'none';
        if (shirtLabel) shirtLabel.innerText = 'Cores (Pele, Camisa, Cabelo)';

        // Filtra cabelos masculinos no menu
        if (selHair) {
            selHair.innerHTML = `
                ${maleHairs.map(h => `<option value="${h}">${getHairDisplayName(h)}</option>`).join('')}
            `;
            selHair.value = playerCustomization.hairType;
        }
    }
    updatePreview();
}

function renderColorGrid(elementId, colors, property) {
    const grid = document.getElementById(elementId);
    if (!grid) return;
    grid.innerHTML = '';
    colors.forEach(color => {
        const div = document.createElement('div');
        div.className = 'color-sq';
        div.style.background = color;
        div.onclick = () => { playerCustomization[property] = color; updatePreview(); };
        grid.appendChild(div);
    });
}

window.startNewGame = function() { // Renamed from startGame
    // Reset everything to a fresh game state
    if (!player) player = new Player();
    player.reset();
    // Regenerate world (scenery and NPCs)
    sceneryItems.length = 0;
    npcs.forEach(n => n.element.remove());
    npcs.length = 0;
    generateInitialWorld(); // New function to generate world

    // Limpa o save do usuário atual para que comece um novo mundo
    if (currentUser) {
        const data = window.GameDB.load(currentUser);
        if (data) {
            // Reseta o progresso mas mantém customização
            data.progress = {
                scroll: 0,
                hp: 100,
                inventory: Array(16).fill(null),
                world: {
                    scenery: [],
                    npcs: []
                }
            };
            window.GameDB.save(currentUser, data);
        }
    }

    // Reseta scroll e inventário
    scrollOffset = 0;
    inventory = Array(16).fill(null);
    player.health = 100;
    updateHealthUI(player.health);
    updateInventoryUI();

    document.getElementById('menu-overlay').style.display = 'none';
    gameState = 'playing';
    // Aplica customização ao player real
    if (player) player.applyCustomization(playerCustomization);

    // Salva o estado inicial do mundo se o usuário estiver logado
    if (currentUser) window.saveAccount(true);
}

window.continueGame = function() {
    if (currentUser && currentPass && doAccountLoad(currentUser, currentPass, true)) {
        document.getElementById('menu-overlay').style.display = 'none';
        gameState = 'playing';
        player.applyCustomization(playerCustomization); // Re-apply customization after loading
    } else {
        alert("Nenhum jogo salvo para continuar ou falha ao carregar. Por favor, inicie um novo jogo ou faça login.");
    }
}

window.saveAvatarConfig = function() {
    if (player) player.applyCustomization(playerCustomization);
    if (currentUser) window.saveAccount(true); // Salva no banco de dados automaticamente se estiver logado
    switchScreen('screen-main');
}

function toggleInventory() {
    if (gameState !== 'playing') return;
    isInventoryOpen = !isInventoryOpen;
    document.getElementById('inventory-overlay').classList.toggle('active', isInventoryOpen);
    if (isInventoryOpen) updateInventoryUI();
}

window.equipItem = function(index) {
    const item = inventory[index];
    if (item && (item.type === 'sword' || item.type === 'axe')) {
        player.equippedItem = (player.equippedItem === item.type) ? null : item.type;
    } else {
        player.equippedItem = null;
    }
    updateInventoryUI();
    if (currentUser) saveAccount(true);
};

window.setInventoryTab = function(tab) {
    currentInventoryTab = tab;
    updateInventoryUI();
}

function addToInventory(item, count) {
    const existing = inventory.find(s => s && s.type === item);
    if (existing) {
        existing.count += count;
    } else {
        const emptyIndex = inventory.findIndex(s => s === null);
        if (emptyIndex !== -1) {
            inventory[emptyIndex] = { type: item, count: count };
        }
    }
    updateInventoryUI();
    // Salva automaticamente se estiver logado
    if (currentUser) saveAccount(true);
}

window.craftItem = function(itemId) {
    const recipes = {
        sword: { wood: 2 },
        axe: { wood: 3 }
    };
    
    const recipe = recipes[itemId];
    const woodSlot = inventory.find(s => s && s.type === 'wood');
    
    if (woodSlot && woodSlot.count >= recipe.wood) {
        woodSlot.count -= recipe.wood;
        if (woodSlot.count <= 0) {
            const idx = inventory.indexOf(woodSlot);
            inventory[idx] = null;
        }
        addToInventory(itemId, 1);
        alert(`Você fabricou: ${itemId === 'sword' ? 'Espada' : 'Machado'}!`);
    }
}

function updateInventoryUI() {
    const container = document.getElementById('inventory-content');
    if (!container) return;

    // Atualiza botões de aba
    document.getElementById('btn-tab-inv').className = `tab-btn ${currentInventoryTab === 'items' ? 'active' : ''}`;
    document.getElementById('btn-tab-craft').className = `tab-btn ${currentInventoryTab === 'craft' ? 'active' : ''}`;

    if (currentInventoryTab === 'items') {
        container.innerHTML = `<div class="inventory-grid">
            ${inventory.map((slot, index) => `
                <div class="inventory-slot ${slot && player && player.equippedItem === slot.type ? 'equipped' : ''}" 
                     onclick="window.equipItem(${index})">
                    ${slot ? `<canvas class="item-icon-canvas" data-type="${slot.type}" width="48" height="48"></canvas><div class="slot-count">${slot.count}</div>` : ''}
                </div>
            `).join('')}
        </div>`;
    } else {
        const woodCount = inventory.find(s => s && s.type === 'wood')?.count || 0;
        const recipes = [
            { id: 'sword', name: 'Espada de Madeira', cost: 2, icon: '⚔️' },
            { id: 'axe', name: 'Machado de Madeira', cost: 3, icon: '🪓' }
        ];

        container.innerHTML = `<div class="crafting-list">
            ${recipes.map(r => `
                <div class="craft-item">
                    <div style="display:flex; align-items:center; gap:10px">
                        <canvas class="item-icon-canvas" data-type="${r.id}" width="48" height="48"></canvas>
                        <div>
                            <div>${r.name}</div>
                            <div style="font-size:10px; color:${woodCount >= r.cost ? '#4CAF50' : '#f44336'}">
                                Custo: ${r.cost} Madeiras (Você tem: ${woodCount})
                            </div>
                        </div>
                    </div>
                    <button class="btn-craft" ${woodCount < r.cost ? 'disabled' : ''} 
                        onclick="craftItem('${r.id}')">Fabricar</button>
                </div>
            `).join('')}
        </div>`;
    }

    // Renderiza os ícones Pixel Art nos canvases gerados
    document.querySelectorAll('.item-icon-canvas').forEach(canvas => {
        const ctx = canvas.getContext('2d');
        const type = canvas.dataset.type;
        ItemDrawer.drawItem(ctx, type, 0, 0, 3); // Escala 3 para ícone de 48px (16*3)
    });
}

// Color palette for sky and celestial bodies
const daySky = '#87CEEB'; // Light blue
const nightSky = '#1A237E'; // Dark blue
const sunriseSky = '#FF9800'; // Orange
const sunsetSky = '#FF5722';  // Deep Orange

const sunColor = '#FFEB3B'; // Yellow
const moonColor = '#E0E0E0'; // Light gray

// Helper function to interpolate colors
function hexToRgb(hex) {
    const bigint = parseInt(hex.slice(1), 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return { r, g, b };
}

// Ajusta o canvas para o tamanho total da janela
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    // Recalcular posições que dependem do tamanho da tela se necessário
    if (player) {
        player.pos.y = canvas.height - player.hitboxHeight - 40;
    }
}

window.addEventListener('resize', resizeCanvas);
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// Helper function to interpolate colors (moved here for scope)
function rgbToHex(r, g, b) {
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).padStart(6, '0').toUpperCase();
}

function lerpColor(color1, color2, factor) {
    const rgb1 = hexToRgb(color1);
    const rgb2 = hexToRgb(color2);

    const r = Math.round(rgb1.r + (rgb2.r - rgb1.r) * factor);
    const g = Math.round(rgb1.g + (rgb2.g - rgb1.g) * factor);
    const b = Math.round(rgb1.b + (rgb2.b - rgb1.b) * factor);

    return rgbToHex(r, g, b);
}

// Configurações Globais
const gravity = 0.6;
const gameSpeed = 3;
let scrollOffset = 0; // Controla a distância percorrida na fase

// Gerenciador de Itens Pixel Art (ItemDrawer)
const ItemDrawer = {
    colors: {
        1: '#885C6E', // Roxo/Madeira Clara
        2: '#3D3750', // Roxo Escuro/Sombra
        3: '#6E7A96'  // Azul Metalizado
    },
    // Helper para gerar tons mais escuros para a sombra do cabelo
    getShadowColor: function(hex) {
        const rgb = hexToRgb(hex);
        const r = Math.max(0, rgb.r - 40);
        const g = Math.max(0, rgb.g - 40);
        const b = Math.max(0, rgb.b - 40);
        return rgbToHex(r, g, b);
    },
    items: {
        wood: [
            [0,0,0,0,0,0,0,0,0,0,2,2,0,0,0,0],
            [0,0,0,0,0,0,0,0,0,2,1,1,2,0,0,0],
            [0,0,0,0,0,0,0,0,2,1,1,1,1,2,0,0],
            [0,0,0,0,0,0,0,2,1,1,1,1,1,1,2,0],
            [0,0,0,0,0,0,2,1,1,1,1,1,1,1,2,0],
            [0,0,0,0,0,2,1,1,1,1,1,1,1,2,0,0],
            [0,0,0,0,2,1,1,1,1,1,1,1,2,0,0,0],
            [0,0,0,2,1,1,1,1,1,1,1,2,0,0,0,0],
            [0,0,2,1,1,1,1,1,1,1,2,0,0,0,0,0],
            [0,2,1,1,1,1,1,1,1,2,0,0,0,0,0,0],
            [2,1,1,1,1,1,1,1,2,0,0,0,0,0,0,0],
            [2,1,1,1,1,1,1,2,0,0,0,0,0,0,0,0],
            [0,2,1,1,1,1,2,0,0,0,0,0,0,0,0,0],
            [0,0,2,1,1,2,0,0,0,0,0,0,0,0,0,0],
            [0,0,0,2,2,0,0,0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
        ],
        sword: [
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,2],
  [0,0,0,0,0,0,0,0,0,0,0,0,1,1,2,0],
  [0,0,0,0,0,0,0,0,0,0,0,1,1,2,0,0],
  [0,0,0,0,0,0,0,0,0,0,1,1,2,0,0,0],
  [0,0,0,0,0,0,0,0,0,1,1,2,0,0,0,0],
  [0,0,0,0,0,0,0,0,1,1,2,0,0,0,0,0],
  [0,0,0,0,0,0,0,1,1,2,0,0,0,0,0,0],
  [0,0,0,0,0,0,1,1,2,0,0,0,0,0,0,0],
  [0,0,0,0,0,1,1,2,0,0,0,0,0,0,0,0],
  [0,1,1,0,1,1,2,0,0,0,0,0,0,0,0,0],
  [0,0,1,2,1,2,0,0,0,0,0,0,0,0,0,0],
  [0,0,1,1,2,1,0,0,0,0,0,0,0,0,0,0],
  [0,1,1,2,1,1,0,0,0,0,0,0,0,0,0,0],
  [1,1,2,0,0,1,0,0,0,0,0,0,0,0,0,0],
  [1,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
        ],
        axe: [
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,2,2,1,0,0],
  [0,0,0,0,0,0,0,0,0,0,2,2,1,2,2,0],
  [0,0,0,0,0,0,0,0,0,2,2,1,2,2,2,2],
  [0,0,0,0,0,0,0,0,2,2,1,2,2,2,2,2],
  [0,0,0,0,0,0,0,2,2,1,0,2,2,2,2,0],
  [0,0,0,0,0,0,2,2,1,0,0,0,2,2,0,0],
  [0,0,0,0,0,2,2,1,0,0,0,0,2,0,0,0],
  [0,0,0,0,2,2,1,0,0,0,0,0,0,0,0,0],
  [0,0,0,2,2,1,0,0,0,0,0,0,0,0,0,0],
  [0,0,2,2,1,0,0,0,0,0,0,0,0,0,0,0],
  [0,2,2,1,0,0,0,0,0,0,0,0,0,0,0,0],
  [2,2,1,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [2,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
        ]
    },
    drawItem: function(ctx, type, x, y, scale, customColor = null) {
        const matrix = this.items[type];
        if (!matrix) return;
        const palette = customColor ? { 1: customColor, 2: this.getShadowColor(customColor) } : this.colors;
        matrix.forEach((row, rowIndex) => {
            row.forEach((pixel, colIndex) => {
                if (pixel !== 0) {
                    ctx.fillStyle = palette[pixel] || '#000';
                    ctx.fillRect(x + (colIndex * scale), y + (rowIndex * scale), scale, scale);
                }
            });
        });
    }
};

// Input Handling
const keys = {
    a: { pressed: false },
    d: { pressed: false },
    w: { pressed: false },
    s: { pressed: false },
    shift: { pressed: false }
};

// 1. CLASSE DE FUNDO (PARALLAX)
class Layer {
    constructor(color, speedModifier, height, yOffset = 0) {
        this.color = color;
        this.speedModifier = speedModifier;
        this.height = height;
        this.yOffset = yOffset;
        this.x = 0;
    }
    update() {
        this.x = -(scrollOffset * this.speedModifier) % canvas.width;
    }
    draw() {
        ctx.fillStyle = this.color;
        const groundY = canvas.height - this.height - this.yOffset;
        // Desenha duas vezes para o loop infinito
        ctx.fillRect(this.x, groundY, canvas.width + 2, this.height);
        ctx.fillRect(this.x + canvas.width, groundY, canvas.width + 2, this.height);

        // Adiciona detalhes animados apenas na camada principal do chão
        if (this.speedModifier === 1) {
            this.drawDetails(groundY);
        }
    }

    drawDetails(y) {
        const spacing = 40;
        // Encontra o primeiro ponto da grade no mundo que está visível na tela
        const startWorldX = Math.floor(scrollOffset / spacing) * spacing;
        
        // Itera pelas coordenadas do MUNDO, não da tela, para garantir que a vegetação seja fixa
        for (let worldX = startWorldX; worldX < scrollOffset + canvas.width + spacing; worldX += spacing) {
            const screenX = worldX - scrollOffset;
            
            // O "noise" (ruído) agora é baseado na posição fixa do mundo
            const noise = Math.sin(worldX * 0.01) + Math.cos(worldX * 0.005);
            if (noise < 0.3) continue;

            const sway = Math.sin((performance.now() / 400) + (worldX * 0.5)) * 5;
            const randHeight = 8 + (Math.sin(worldX) * 6);
            
            // Grama animada (matinhos)
            ctx.strokeStyle = '#1B5E20';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(screenX, y);
            ctx.lineTo(screenX + sway, y - randHeight);
            ctx.moveTo(screenX + 5, y);
            ctx.lineTo(screenX + 5 + (sway * 0.8), y - (randHeight * 0.7));
            ctx.stroke();

            if (noise > 0.7) {
                const flowerColors = ['#F44336', '#FFEB3B', '#BA68C8', '#FFFFFF'];
                ctx.fillStyle = flowerColors[Math.abs(Math.floor(worldX)) % flowerColors.length];
                ctx.fillRect(screenX + 15, y + 5 + (Math.sin(worldX) * 10), 4, 4);
            }
        }
    }
}

class MountainLayer {
    constructor(color, speedModifier, height, yOffset) {
        this.color = color;
        this.speedModifier = speedModifier;
        this.height = height;
        this.yOffset = yOffset;
    }
    update() {} // Lógica de movimento baseada no scrollOffset processada diretamente no draw
    draw() {
        const baseY = canvas.height - this.yOffset;
        const viewOffset = scrollOffset * this.speedModifier;
        const step = 50; // Distância fixa entre pontos no MUNDO
        const margin = 100;

        // Gradiente Noir (Profundidade)
        const gradient = ctx.createLinearGradient(0, baseY - this.height - 60, 0, baseY);
        gradient.addColorStop(0, '#050505'); // Topo mais escuro
        gradient.addColorStop(1, this.color); // Base com a cor original
        ctx.fillStyle = gradient;
        
        // Função auxiliar para calcular a altura em qualquer coordenada do mundo
        const getTerrainHeight = (worldX) => {
            // Combinação de 3 frequências para irregularidade orgânica
            const noise = Math.sin(worldX * 0.005) * 45 + 
                          Math.sin(worldX * 0.012) * 20 + 
                          Math.sin(worldX * 0.03) * 8;
            
            const gapNoise = Math.sin(worldX * 0.003);
            let h = Math.max(0, this.height + noise);
            if (gapNoise > 0.45) h = 0; // Aberturas orgânicas
            return baseY - h;
        };

        // Sincronizar os pontos de amostragem com o MUNDO.
        // Isso garante que a geometria seja rígida e apenas deslize pela tela.
        const startWorldX = Math.floor(viewOffset / step) * step - margin;
        const endWorldX = viewOffset + canvas.width + margin;

        ctx.beginPath();
        
        let lastSX, lastSY;
        let first = true;

        for (let wx = startWorldX; wx <= endWorldX; wx += step) {
            const sx = wx - viewOffset; // Posição na tela (float para precisão de sub-pixel)
            const sy = getTerrainHeight(wx);

            if (first) {
                ctx.moveTo(sx, baseY);
                ctx.lineTo(sx, sy);
                first = false;
            } else {
                const midX = (lastSX + sx) / 2;
                const midY = (lastSY + sy) / 2;
                ctx.quadraticCurveTo(lastSX, lastSY, midX, midY);
            }
            lastSX = sx;
            lastSY = sy;
        }

        ctx.lineTo(lastSX, baseY);
        ctx.closePath();
        ctx.fill();
    }
}

class WaterLayer {
    constructor(color, speedModifier, height, yOffset) {
        this.color = color;
        this.speedModifier = speedModifier;
        this.height = height;
        this.yOffset = yOffset;
    }
    update() {}
    draw() {
        const waterY = canvas.height - this.height - this.yOffset;
        ctx.fillStyle = this.color;
        ctx.fillRect(0, waterY, canvas.width, this.height);

        // Lógica de Reflexo do Sol/Lua
        const targetX = sunX !== -100 ? sunX : (moonX !== -100 ? moonX : -100);
        if (targetX !== -100) {
            const isSun = sunX !== -100;
            const reflectColor = isSun ? '#FFF176' : '#FFFFFF';
            
            // Desenha pixels de brilho que oscilam e seguem o astro
            for (let i = 0; i < 6; i++) {
                const rowY = waterY + (i * (this.height / 6)) + 2;
                const shimmerWidth = (45 - i * 5) * (isSun ? 1 : 0.7);
                const drift = Math.sin(performance.now() * 0.004 + i) * 15;
                const alpha = 0.2 + (Math.sin(performance.now() * 0.01 + i) + 1) * 0.3;
                
                ctx.fillStyle = reflectColor;
                ctx.globalAlpha = alpha;
                ctx.fillRect(targetX - shimmerWidth/2 + drift, rowY, shimmerWidth, 2);
            }
            ctx.globalAlpha = 1.0;
        }
    }
}

// 2. CLASSE DO JOGADOR
class Player {
    constructor() {
        // Tenta encontrar o elemento ou cria um novo caso não exista no HTML
        let el = document.getElementById('player-visual');
        if (!el) {
            el = document.createElement('div');
            el.id = 'player-visual';
            document.getElementById('game-container').appendChild(el);
        }
        // Força a criação da estrutura necessária com Canvas para evitar o erro de getContext
        el.innerHTML = `
            <div class="upper-part">
                <div class="head"><div class="hair"></div></div>
                <div class="torso"></div>
            </div>
            <div class="leg leg-l"><div class="foot"></div></div>
            <div class="leg leg-r"><div class="foot"></div></div>`;
        this.element = el;
        
        // Adiciona canvas para o item na mão
        const torso = this.element.querySelector('.torso');
        const hCanvas = document.createElement('canvas');
        hCanvas.className = 'hand-item-canvas';
        hCanvas.width = 48;  // Aumentado para escala 3 (16*3)
        hCanvas.height = 48;
        torso.appendChild(hCanvas);
        this.handCtx = hCanvas.getContext('2d');

        this.pos = { x: 100, y: 100 };
        this.vel = { x: 0, y: 0 };
        this.width = 36; // 12 pixels * 3
        
        // Inicializa dimensões padrão para evitar que o personagem desapareça no menu
        this.hitboxHeight = 72;
        this.state = 'idle'; // idle, walk, jump, crouch
        this.facing = 'right';
        this.onGround = false;
        this.equippedItem = null;
        
        this.health = 100;
        this.maxHealth = 100;
        this.isPunching = false;
        this.isDead = false;
        this.hitTimer = 0;
        this.target = null;

        // Aplica a customização inicial imediatamente
        this.applyCustomization(playerCustomization);

        // Configuração de Animação (Para quando você carregar o PNG)
        this.frame = 0;
        this.maxFrames = 6;
        this.frameTimer = 0;
    }

    reset() {
        this.pos = { x: 100, y: 100 };
        this.vel = { x: 0, y: 0 };
        this.state = 'idle';
        this.facing = 'right';
        this.onGround = false;
        this.equippedItem = null; // Clear equipped item
        this.health = 100;
        this.isPunching = false;
        this.isDead = false;
        this.hitTimer = 0;
        
        // Reset visual classes
        this.element.className = `character idle`;
        this.element.style.left = `${this.pos.x}px`;
        this.element.style.top = `${this.pos.y}px`;

        this.applyCustomization(playerCustomization); // Apply default customization
        if (this.handCtx) this.handCtx.clearRect(0, 0, 48, 48); // Clear any existing item in hand
    }
    draw() {
    }

    attack() {
        if (this.isPunching || this.isDead) return;
        
        this.isPunching = true;
        setTimeout(() => this.isPunching = false, 200);

        // Cálculo de centro para hit preciso (largura é 36px, então centro é +18)
        const playerCenterX = this.pos.x + 18 + scrollOffset;
        const damage = this.equippedItem === 'sword' ? 35 : (this.equippedItem === 'axe' ? 45 : 15); 

        // Atacar Animais
        animals.forEach(animal => {
            const dist = Math.abs(playerCenterX - animal.worldX);
            if (dist < 60) {
                animal.takeDamage(damage, playerCenterX);
            }
        });

        npcs.forEach(npc => {
            const npcCenterX = npc.worldX + 18;
            const dist = Math.abs(playerCenterX - npcCenterX);
            
            if (dist < 80 && !npc.isInside) { // Aumentado alcance para 80px
                npc.takeDamage(damage, playerCenterX, this);
            }
        });

        // Detectar hits em Árvores
        sceneryItems.forEach(item => { 
            if (item.type === 'tree' && !item.isCut) {
                const dist = Math.abs(playerCenterX - item.worldX);
                if (dist < 80) {
                    const power = this.equippedItem === 'axe' ? 3 : 1;
                    item.takeHit(power);
                }
            }
        });
    }

    takeDamage(amount, sourceX, attacker) {
        if (this.isDead) return;
        this.health = Math.max(0, this.health - amount);
        updateHealthUI(this.health);
        
        // Feedback visual do player
        this.hitTimer = 10; 
        
        // Knockback do player
        this.vel.x = (this.facing === 'right' ? -10 : 10);

        if (this.health <= 0) {
            this.isDead = true;
            document.body.classList.add('game-over-active');
            document.getElementById('death-screen').style.display = 'flex';
        }
    }

    respawn() {
        this.health = 100;
        this.isDead = false;
        this.pos.x = 100;
        this.vel = { x: 0, y: 0 };
        scrollOffset = 0; // Volta para o início do mapa
        npcs.forEach(npc => npc.resetBehavior()); // NPCs esquecem o medo/raiva
        updateHealthUI(this.health);
        document.body.classList.remove('game-over-active');
        document.getElementById('death-screen').style.display = 'none';
    }

    update() {
        const genderClass = playerCustomization.gender || 'male';
        const patternClass = genderClass === 'female' ? (playerCustomization.dressPattern || 'solid') : '';

        if (this.isDead) {
            // Garante que o player morto aplique a classe 'dead' e mantenha a posição no scroll
            this.element.className = `character dead ${genderClass} ${patternClass} ${this.facing === 'left' ? 'facing-left' : ''} ${this.hitTimer > 0 ? 'hit-flash' : ''}`;
            this.element.style.left = `${this.pos.x}px`;
            this.element.style.top = `${this.pos.y}px`;
            return;
        }

        // 1. Aplicar Gravidade ao vetor de velocidade primeiro
        this.vel.y += gravity;

        // Pulo Responsivo
        if (keys.w.pressed && this.onGround) {
            this.vel.y = -12;
            this.onGround = false;
        }

        const groundLevel = canvas.height - 40;

        // 2. Detecção de Colisão AABB com o Solo (Look-ahead)
        // Verificamos: "Se eu me mover agora, eu passarei do solo?"
        if (this.pos.y + this.hitboxHeight + this.vel.y >= groundLevel) {
            this.vel.y = 0; // Para a queda
            this.pos.y = groundLevel - this.hitboxHeight; // Ajusta exatamente no topo
            this.onGround = true;
        } else {
            this.onGround = false;
        }

        // Movimentação Lateral e Scroll
        const speed = keys.shift.pressed ? 9 : 5;

        if (keys.d.pressed && this.pos.x < canvas.width / 2) {
            this.vel.x = speed;
        } else if (keys.a.pressed && this.pos.x > canvas.width / 4) {
            this.vel.x = -speed;
        } else {
            this.vel.x = 0;
            // Efeito de Scroll da Fase
            if (keys.d.pressed) scrollOffset += speed;
            if (keys.a.pressed && scrollOffset > 0) scrollOffset -= speed;
        }

        // Atualiza facing baseado no movimento real (vel.x) para evitar bugs
        if (this.vel.x !== 0) {
            this.facing = this.vel.x > 0 ? 'right' : 'left';
        } else if (keys.d.pressed) {
            this.facing = 'right';
        } else if (keys.a.pressed) {
            this.facing = 'left';
        }

        // 3. Aplicar as velocidades finais às posições
        this.pos.x += this.vel.x;
        this.pos.y += this.vel.y;

        // Gerencia tempo do flash de dano
        if (this.hitTimer > 0) this.hitTimer--;

        // Máquina de Estados Simples
        if (this.isPunching) this.state = 'punching';
        else if (!this.onGround) this.state = 'jump';
        else if (keys.s.pressed) this.state = 'crouch';
        else if (keys.d.pressed || keys.a.pressed) this.state = 'walk';
        else this.state = 'idle';

        // Atualiza renderização da mão
        this.handCtx.clearRect(0, 0, 48, 48);
        if (this.equippedItem) {
            // Escala 3 para combinar com os "pixels" do corpo do personagem
            ItemDrawer.drawItem(this.handCtx, this.equippedItem, 0, 0, 3);
        }

        // Atualiza o estilo de cabelo via CSS
        const hairEl = this.element.querySelector('.hair');
        if (hairEl) hairEl.className = 'hair ' + (playerCustomization.hairType || 'hair-short');

        // Sincroniza o DOM com a lógica do jogo
        this.element.className = `character ${genderClass} ${patternClass} ${this.state} ${this.facing === 'left' ? 'facing-left' : ''} 
            ${this.isPunching ? 'punching' : ''} ${this.hitTimer > 0 ? 'hit-flash' : ''} 
            ${this.equippedItem ? 'holding-item' : ''}`;
        
        // Usamos left/top para posicionamento para liberar o transform para o CSS
        this.element.style.left = `${this.pos.x}px`;
        this.element.style.top = `${this.pos.y}px`;
    }

    applyCustomization(c) {
        const h = c.height === 'low' ? {t:6, l:6} : (c.height === 'high' ? {t:10, l:10} : {t:8, l:8});
        
        // Recalcula a altura real da hitbox (8 base + torso + pernas) * escala 3
        this.hitboxHeight = (8 + h.t + h.l) * 3;

        // Reposiciona o player imediatamente para que os pés toquem o chão (groundLevel = canvas.height - 40)
        this.pos.y = (canvas.height - 40) - this.hitboxHeight;

        this.element.style.setProperty('--color-skin', c.skinColor);
        this.element.style.setProperty('--color-shirt', c.shirtColor);
        this.element.style.setProperty('--color-pants', c.pantsColor);
        this.element.style.setProperty('--color-hair', c.hairColor);
        this.element.style.setProperty('--h-torso', h.t);
        this.element.style.setProperty('--h-legs', h.l);
        this.element.style.setProperty('--h-arms', h.t + 2);
        
        // Define gênero
        const gender = c.gender || 'male';
        this.element.classList.remove('male', 'female');
        this.element.classList.add(gender);
        
        // Limpa padrões de vestido anteriores
        this.element.classList.remove('solid', 'flowers', 'dots', 'stripes');
        
        // Se é mulher, aplica cor e padrão do vestido
        if (gender === 'female') {
            this.element.style.setProperty('--color-dress', c.shirtColor);
            this.element.classList.add(c.dressPattern || 'solid');
        }
    }
}

// 3. EVENTOS (PASSAROS)
class Bird {
    constructor() {
        this.x = canvas.width + Math.random() * 500;
        this.y = 50 + Math.random() * 100;
        this.speed = 2 + Math.random() * 3;
    }
    update() {
        this.x -= this.speed;
        if (this.x < -20) this.x = canvas.width + 500;
        ctx.fillStyle = "black";
        ctx.fillRect(this.x, this.y, 4, 2); // Representação simples
    }
}

// --- CLASSE DE PARTÍCULA DE FUMAÇA ---
class SmokeParticle {
    constructor(worldX, y) {
        this.worldX = worldX;
        this.y = y;
        this.size = 4 + Math.random() * 8;
        this.opacity = 0.4 + Math.random() * 0.3;
        this.vx = (Math.random() - 0.5) * 0.8; // Balanço horizontal
        this.vy = -0.5 - Math.random() * 1;    // Sobe
    }
    update() {
        this.worldX += this.vx;
        this.y += this.vy;
        this.size *= 0.98; // Diminui o tamanho gradualmente
        this.opacity -= 0.005; // Some aos poucos
    }
    draw() {
        ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity})`;
        ctx.beginPath();
        ctx.arc(this.worldX - scrollOffset, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

// 3. CENÁRIO (Árvores e Vilas)
class Scenery {
    constructor(worldX, type, options = {}) {
        this.worldX = worldX;
        this.options = options;
        this.type = type; // 'tree', 'house'
        this.color = options.color || '#795548';
        this.roofColor = options.roofColor || '#3E2723';
        this.floors = options.floors || 1;
        this.width = options.width || 100;
        this.roofType = options.roofType || 'triangle';
        this.treeType = options.treeType || 'round'; // 'round', 'pine', 'cherry', 'bush'
        this.foliageColor = options.foliageColor || (this.treeType === 'cherry' ? '#FFB7C5' : '#2E7D32');
        this.trunkHeight = options.trunkHeight || 80;
        this.isCut = false;
        this.hp = 3; 
        this.hasChimney = options.hasChimney || false;
    }

    takeHit(power = 1) {
        if (this.isCut) return;
        this.hp -= power;
        const woodGained = Math.floor(Math.random() * 3) + 1;
        addToInventory('wood', woodGained);
        
        if (this.hp <= 0) {
            this.isCut = true;
        }
    }

    draw() {
        const screenX = this.worldX - scrollOffset;
        const groundY = canvas.height - 40;

        if (this.type === 'tree') {
            if (this.isCut) {
                ctx.fillStyle = '#3E2723';
                ctx.fillRect(screenX + 5, groundY - 15, 10, 15); // Toco da árvore
                return;
            }
            ctx.fillStyle = '#3E2723';
            ctx.fillRect(screenX + 5, groundY - this.trunkHeight, 10, this.trunkHeight);
            
            ctx.fillStyle = this.foliageColor;
            if (this.treeType === 'pine') {
                // Pinheiro (Camadas triangulares empilhadas corretamente para CIMA)
                for(let i = 0; i < 3; i++) {
                    ctx.beginPath();
                    const layerBottomY = groundY - this.trunkHeight + 10 - (i * 15);
                    ctx.moveTo(screenX - 25 + (i * 5), layerBottomY);
                    ctx.lineTo(screenX + 10, layerBottomY - 40);
                    ctx.lineTo(screenX + 45 - (i * 5), layerBottomY);
                    ctx.fill();
                }
            } else if (this.treeType === 'cherry') {
                // Cerejeira (Copa em formato de nuvem rosa acima do tronco)
                ctx.beginPath();
                const foliageY = groundY - this.trunkHeight;
                ctx.arc(screenX + 10, foliageY - 15, 30, 0, Math.PI * 2); // Topo central
                ctx.arc(screenX - 10, foliageY, 25, 0, Math.PI * 2);      // Lateral esquerda
                ctx.arc(screenX + 30, foliageY, 25, 0, Math.PI * 2);      // Lateral direita
                ctx.fill();
            } else if (this.treeType === 'bush') {
                // Arbusto (Copa arredondada no topo do tronco curto)
                ctx.beginPath();
                ctx.arc(screenX + 10, groundY - this.trunkHeight, 25, 0, Math.PI * 2);
                ctx.fill();
            } else {
                // Padrão Redonda
                ctx.beginPath();
                ctx.arc(screenX + 10, groundY - this.trunkHeight, 40, 0, Math.PI * 2);
                ctx.fill();
                if (this.foliageColor.includes('32') || this.foliageColor.includes('47')) {
                    ctx.fillStyle = '#D32F2F'; // Frutinhas
                    ctx.fillRect(screenX - 5, groundY - this.trunkHeight - 15, 4, 4);
                    ctx.fillRect(screenX + 18, groundY - this.trunkHeight - 8, 4, 4);
                }
            }
        } else if (this.type === 'house') {
            const floorH = 160; // Altura proporcional para as casas procedurais
            const totalH = floorH * this.floors;
            const y = groundY - totalH;
            const isNight = ambientBrightness < 0.7;
            const doorCenterX = this.worldX + this.width / 2;
            
            // Lógica das luzes: acendem se for noite E houver algum NPC desta casa lá dentro
            const hasNpcsInside = npcs.some(n => Math.abs(n.homeX - doorCenterX) < 5 && n.isInside && !n.isDead);

            // Corpo da Casa
            ctx.fillStyle = this.color;
            ctx.fillRect(screenX, y, this.width, totalH);
            
            // Chaminé (Desenhar antes do telhado para ficar atrás)
            if (this.hasChimney) {
                ctx.fillStyle = this.color;
                ctx.fillRect(screenX + 20, y - 40, 15, 45);
                // Spawn de fumaça (apenas se estiver visível na tela para performance)
                if (Math.random() < 0.1 && screenX > -50 && screenX < canvas.width + 50) {
                    smokeParticles.push(new SmokeParticle(this.worldX + 27, y - 45));
                }
            }

            // Telhado
            ctx.fillStyle = this.roofColor;
            ctx.beginPath();
            ctx.moveTo(screenX - 15, y);
            ctx.lineTo(screenX + this.width / 2, y - 60);
            ctx.lineTo(screenX + this.width + 15, y);
            ctx.fill();

            // Porta
            ctx.fillStyle = '#3E2723';
            ctx.fillRect(screenX + this.width/2 - 20, groundY - 60, 40, 60);
            
            // Janelas para cada andar
            ctx.fillStyle = (isNight && hasNpcsInside) ? '#FFEB3B' : '#81D4FA';
            for (let i = 0; i < this.floors; i++) {
                const windowY = y + (i * floorH) + 40;
                ctx.fillRect(screenX + 25, windowY, 35, 35);
                ctx.fillRect(screenX + this.width - 60, windowY, 35, 35);
            }
        }
    }
}

// --- CLASSE ANIMAL ---
class Animal {
    constructor(worldX, type) {
        this.worldX = worldX;
        this.type = type; // 'sheep' ou 'rabbit'
        this.health = type === 'sheep' ? 100 : 40; // Vida aumentada consideravelmente
        this.isDead = false;
        this.deathTime = null;
        this.facing = Math.random() > 0.5 ? 'right' : 'left';
        this.velX = 0;
        this.jumpCycle = 0; // Controlador da senoide do pulo
        this.state = Math.random() > 0.5 ? 'walk' : 'idle';
        this.jumpTimer = 0;

        this.element = document.createElement('div');
        this.element.className = `animal ${this.type}`;
        this.element.innerHTML = `
            <div class="animal-body">
                ${type === 'sheep' ? '<div class="wool-extra"></div>' : ''}
                <div class="tail"></div>
                <div class="animal-head">
                    ${type === 'sheep' ? '<div class="sheep-ears"></div>' : '<div class="ears"></div>'}
                    <div class="eye"></div>
                </div>
                <div class="animal-legs">
                    <div class="a-leg"></div><div class="a-leg"></div>
                    <div class="a-leg"></div><div class="a-leg"></div>
                </div>
            </div>`;
        document.getElementById('game-container').appendChild(this.element);
    }

    takeDamage(amount, sourceX) {
        if (this.isDead) return;
        this.health -= amount;
        this.element.classList.add('hit-flash');
        setTimeout(() => this.element.classList.remove('hit-flash'), 100);

        // Fuga desesperada ao levar dano
        this.velX = (this.worldX > sourceX ? 8 : -8);
        this.state = 'run';

        if (this.health <= 0) {
            this.isDead = true;
            this.deathTime = performance.now() - startTime;
            this.element.classList.add('dead');
            // Drop de carne/item pode ser adicionado aqui depois
        }
    }

    update() {
        if (this.isDead) {
            const screenX = this.worldX - scrollOffset;
            this.element.style.left = `${screenX}px`;
            this.element.style.display = (screenX < -100 || screenX > canvas.width + 100) ? 'none' : 'block';
            return;
        }

        const distToPlayer = Math.abs(this.worldX - (player.pos.x + scrollOffset));
        let jumpY = 0;
        
        // IA de Fuga
        if (distToPlayer < 300) {
            this.state = 'run';
            const dir = Math.sign(this.worldX - (player.pos.x + scrollOffset));
            this.facing = dir > 0 ? 'right' : 'left';
            this.velX = dir * (this.type === 'sheep' ? 4 : 6);
        } else {
            // Comportamento calmo
            if (Math.random() < 0.02) this.facing = this.facing === 'right' ? 'left' : 'right';
            if (Math.random() < 0.03) this.state = this.state === 'idle' ? 'walk' : 'idle'; // Mais ativo
            
            if (this.state === 'walk') {
                const speed = (this.type === 'sheep' ? 1.2 : 1.5);
                this.velX = (this.facing === 'right' ? speed : -speed);
            } else {
                this.velX = 0;
            }
        }

        // Pulo do coelho (agora pula via código para um efeito de saltito real e fluido)
        if (this.type === 'rabbit' && this.state !== 'idle') {
            this.jumpCycle += (this.state === 'run' ? 0.3 : 0.15);
            jumpY = Math.abs(Math.sin(this.jumpCycle)) * -12;
        }

        this.worldX += this.velX;

        const screenX = this.worldX - scrollOffset;
        const groundY = (canvas.height - 40 - (this.type === 'sheep' ? 35 : 15)) + jumpY;

        this.element.style.left = `${screenX}px`;
        this.element.style.top = `${groundY}px`;
        this.element.style.display = (screenX < -200 || screenX > canvas.width + 200) ? 'none' : 'block';
        
        this.element.style.transform = `scaleX(${this.facing === 'left' ? -1 : 1})`;
        
        this.element.className = `animal ${this.type} ${this.state} ${this.isDead ? 'dead' : ''}`;
    }
}

// 4. NPC
class NPC {
    constructor(worldX, homeX, savedData = null) {
        this.worldX = worldX;
        this.homeX = homeX; // homeX agora é o centro exato da porta
        this.isInside = savedData ? savedData.isInside : false;
        this.behavior = savedData ? savedData.behavior : 'normal'; 
        this.memoryOfPlayer = false;
        this.attackCooldown = 0;
        this.isPunching = false;
        this.talkCooldown = 0; // Cooldown para não conversar o tempo todo
        this.deathTime = (savedData && savedData.isDead) ? (savedData.deathTime || (performance.now() - startTime)) : null;
        this.equippedItem = null; // Inicializa o item equipado do NPC
        this.memoryTimer = 0; // Timer para persistência da agressividade
        this.target = null;
        this.isDead = false;
        this.isZombie = !!(savedData && savedData.isZombie);
        this.health = (savedData && savedData.health !== undefined) ? savedData.health : 100;
        this.hitTimer = 0;

        if (savedData && savedData.visuals) {
            this.hTorso = savedData.visuals.hTorso;
            this.hLegs = savedData.visuals.hLegs;
            this.colors = savedData.visuals.colors;
            this.hairType = savedData.visuals.hairType;
            this.gender = savedData.visuals.gender;
            this.dressColor = savedData.visuals.dressColor;
            this.equippedItem = savedData.equippedItem || null; // Carrega o item equipado do NPC
            this.dressPattern = savedData.visuals.dressPattern;

            if (this.gender === 'male' && femaleHairs.includes(this.hairType)) this.hairType = 'hair-short';
            if (this.gender === 'female' && maleHairs.includes(this.hairType)) this.hairType = 'hair-shoulder';
        } else {
            // Determina gênero aleatoriamente (60% masculino, 40% feminino)
            this.gender = Math.random() < 0.6 ? 'male' : 'female';
            
            // Maximizar aleatoriedade usando as paletas do jogo
            this.hTorso = [6, 8, 10][Math.floor(Math.random() * 3)];
            this.hLegs = [6, 8, 10][Math.floor(Math.random() * 3)];
            
            const skinBase = this.isZombie ? zombieSkinColors : skinColors;
            this.colors = {
                skin: skinBase[Math.floor(Math.random() * skinBase.length)],
                hair: hairColors[Math.floor(Math.random() * hairColors.length)]
            };
            // Para mulheres: usar cores de vestido
            if (this.gender === 'female') {
                this.colors.shirt = shirtColors[Math.floor(Math.random() * shirtColors.length)];
                this.dressPattern = dressPatterns[Math.floor(Math.random() * dressPatterns.length)];
                this.hairType = femaleHairs[Math.floor(Math.random() * femaleHairs.length)];
            } else {
                // Para homens: usar cores de camisa e calça
                this.colors.shirt = shirtColors[Math.floor(Math.random() * shirtColors.length)];
                this.colors.pants = pantsColors[Math.floor(Math.random() * pantsColors.length)];
                this.hairType = maleHairs[Math.floor(Math.random() * maleHairs.length)];
            }
            // Apenas aldeões homens podem ter espadas
            if (!this.isZombie && this.gender === 'male' && Math.random() < 0.3) {
                this.equippedItem = 'sword';
            }
        }

        this.hitboxHeight = (8 + this.hTorso + this.hLegs) * 3;
        this.isDead = savedData ? savedData.isDead : false;

        this.velX = Math.random() > 0.5 ? 1 : -1;
        this.state = 'idle';
        this.talkingTimer = 0;
        this.facing = this.velX > 0 ? 'right' : 'left';
        
        this.element = document.createElement('div');
        this.element.className = `character ${this.gender} ${this.isZombie ? 'zombie' : ''}`;
        this.element.innerHTML = `
            <div class="upper-part">
                <div class="head"><div class="hair"></div></div>
                <div class="torso"></div>
            </div>
            <div class="leg leg-l"><div class="foot"></div></div>
            <div class="leg leg-r"><div class="foot"></div></div>`;
        
        // Adiciona canvas para o item na mão do NPC (similar ao Player)
        const torso = this.element.querySelector('.torso');
        const hCanvas = document.createElement('canvas');
        hCanvas.className = 'hand-item-canvas';
        hCanvas.width = 48;
        hCanvas.height = 48;
        torso.appendChild(hCanvas);
        this.handCtx = hCanvas.getContext('2d');

        // Aplica cores e proporções únicas via CSS Variables
        this.element.style.setProperty('--color-skin', this.colors.skin);
        this.element.style.setProperty('--color-hair', this.colors.hair);
        this.element.style.setProperty('--h-torso', this.hTorso);
        this.element.style.setProperty('--h-legs', this.hLegs);
        this.element.style.setProperty('--h-arms', this.hTorso + 2);
        
        this.element.classList.remove('solid', 'flowers', 'dots', 'stripes');

        // Para mulheres
        if (this.gender === 'female') {
            this.element.style.setProperty('--color-dress', this.colors.shirt);
            this.element.classList.add(this.dressPattern || 'solid');
        } else {
            // Para homens
            this.element.style.setProperty('--color-shirt', this.colors.shirt);
            this.element.style.setProperty('--color-pants', this.colors.pants);
        }
        
        document.getElementById('game-container').appendChild(this.element);
    }

    resetBehavior() {
        this.behavior = 'normal';
        this.memoryOfPlayer = false;
        this.memoryTimer = 0;
        this.isInside = false; // Garante que saiam de casa se estavam escondidos
        this.attackCooldown = 0;
    }

    takeDamage(amount, sourceX, attacker) {
        if (this.isDead) return;

        this.health = Math.max(0, this.health - amount);
        this.hitTimer = 10;
        
        // Se for atacado por um zumbi ou se o alvo atual morreu, muda o foco
        if (!this.target || this.target.isDead || (attacker && attacker.isZombie)) {
            this.target = attacker;
        }

        // Se a vida cair abaixo de 20 (2 corações), o NPC fica com medo e foge para casa
        if (this.health < 20) {
            this.behavior = 'scared';
        }

        // Reação ao ser agredido (Aldeões não defendem Zumbis)
        else if ((this.behavior === 'normal' || this.behavior === 'talking') && !this.isZombie) {
            this.behavior = Math.random() < 0.9 ? 'aggressive' : 'scared';
            if (attacker === player) this.memoryOfPlayer = true;
            
            // Alerta NPCs próximos
            npcs.forEach(n => {
                if (Math.abs(n.worldX - this.worldX) < 400) n.triggerReaction(sourceX, attacker);
            });
        }

        // Knockback ajustado para permitir combos
        const knockDir = this.worldX > sourceX ? 10 : -10;
        this.worldX += knockDir;

        if (this.health <= 0) {
            this.isDead = true;
            this.deathTime = performance.now() - startTime;
        }
    }

    triggerReaction(sourceX, attacker) {
        if (this.isDead || this.behavior !== 'normal') return;
        this.behavior = Math.random() < 0.8 ? 'aggressive' : 'scared'; // Testemunhas também são mais valentes
        this.target = attacker;
        if (attacker === player) this.memoryOfPlayer = true;
    }

    update(allNpcs) {
        // 1. Verificação de Morte (Unificada no topo)
        if (this.isDead) {
            this.renderDead();
            return;
        }
        
        // Garante que zumbis nunca fiquem marcados como "dentro de casa"
        if (this.isZombie) this.isInside = false;

        // Prioridade de alvo agressivo: Se houver zumbi perto, foca nele
        if (this.behavior === 'aggressive' && !this.isZombie && (!this.target || this.target.isDead)) {
            const nearbyZombie = allNpcs.find(n => n.isZombie && !n.isDead && Math.abs(n.worldX - this.worldX) < 500);
            if (nearbyZombie) this.target = nearbyZombie;
        }

        // Defesa Proativa: Aldeões normais atacam zumbis à vista
        if (!this.isZombie && (this.behavior === 'normal' || this.behavior === 'talking') && !this.isInside && !this.isDead) {
            const threat = allNpcs.find(n => n.isZombie && !n.isDead && Math.abs(n.worldX - this.worldX) < 400);
            if (threat) {
                this.behavior = 'aggressive';
                this.target = threat;
            }
        }

        const holdingItemClass = this.equippedItem ? 'holding-item' : '';
        const patternClass = this.gender === 'female' ? (this.dressPattern || 'solid') : '';
        const zombieClass = this.isZombie ? 'zombie' : '';

        // Se for zumbi, limpa a mão para não mostrar itens de aldeão acidentalmente
        if (this.isZombie && this.handCtx) this.handCtx.clearRect(0, 0, 48, 48);

        // Obtém hora atual do relógio global
        const currentMinutes = (dayProgress * 1440 + 300) % 1440;
        const hours = Math.floor(currentMinutes / 60);
        const isZombieActiveTime = hours >= 21 || hours < 4;

        // Lógica Específica de Zumbi
        if (this.isZombie) {
            if (!isZombieActiveTime) {
                // Às 4h da manhã, zumbis ignoram todos e fogem para longe
                const escapeDir = this.worldX > (player.pos.x + scrollOffset) ? 1 : -1;
                this.worldX += escapeDir * 8; // Fuga muito mais rápida ao amanhecer
                this.state = 'walk';
                this.facing = escapeDir > 0 ? 'right' : 'left';
                
                // Despawn agressivo: sumir se sair um pouco da tela ou se o sol subir
                const screenX = this.worldX - scrollOffset;
                if (screenX < -200 || screenX > canvas.width + 200 || hours > 5) {
                    this.element.remove();
                    const idx = allNpcs.indexOf(this);
                    if (idx > -1) allNpcs.splice(idx, 1);
                }
            } else {
                // Busca alvo: Jogador ou outro NPC não-zumbi
                let target = null;
                let minDist = 600; // Raio de visão do zumbi

                if (!player.isDead) {
                    target = { x: player.pos.x + scrollOffset, obj: player };
                    minDist = Math.abs(this.worldX - target.x);
                }

                allNpcs.forEach(n => {
                    if (!n.isDead && !n.isZombie && !n.isInside) { // Ignora mortos e quem está em casa
                        const d = Math.abs(this.worldX - n.worldX);
                        if (d < minDist) {
                            minDist = d;
                            target = { x: n.worldX, obj: n };
                        }
                    }
                });

                if (target) {
                    const dir = target.x - this.worldX;
                    this.facing = dir > 0 ? 'right' : 'left';
                    if (Math.abs(dir) > 40) {
                        this.worldX += Math.sign(dir) * 2;
                        this.state = 'walk';
                    } else {
                        this.state = 'idle';
                        if (this.attackCooldown <= 0) {
                            target.obj.takeDamage(5, this.worldX, this); 
                            this.attackCooldown = 80;
                        }
                    }
                } else {
                    this.state = 'walk';
                    // Movimento errante se não tiver alvo
                    if (Math.random() < 0.02) this.velX *= -1;
                    this.worldX += this.velX * 1.5;
                }
            }

            // Atualiza os contadores para zumbis antes do return
            if (this.attackCooldown > 0) this.attackCooldown--;
            if (this.hitTimer > 0) this.hitTimer--;

            this.renderNPC(zombieClass, patternClass, holdingItemClass);
            return; 
        }

        // Atualiza renderização da mão do NPC
        if (this.handCtx) {
            this.handCtx.clearRect(0, 0, 48, 48);
            if (this.equippedItem && (this.behavior === 'aggressive' || this.behavior === 'scared')) {
                ItemDrawer.drawItem(this.handCtx, this.equippedItem, 0, 0, 3);
            }
        }

        // Atualiza o estilo de cabelo do NPC via CSS
        const hairEl = this.element.querySelector('.hair');
        if (hairEl) hairEl.className = 'hair ' + (this.hairType || 'hair-short');

        const isNight = dayProgress >= 0.625; // NPCs entram exatamente às 20:00 (Progress 0.625)
        const distToPlayer = Math.abs(this.worldX - (player.pos.x + scrollOffset));
        const playerInSight = distToPlayer < 500 && !player.isDead;

        // Lógica de Memória e Esconderijo
        if ((this.behavior === 'scared' || this.behavior === 'hiding')) {
            // Se estiver com medo (por HP baixo ou comportamento), corre para casa
            const distHome = this.homeX - this.worldX;
            if (Math.abs(distHome) > 5) {
                this.worldX += Math.sign(distHome) * 7; // Fuga rápida
                this.state = 'walk';
                this.facing = distHome > 0 ? 'right' : 'left';
                this.isInside = false;
            } else {
                this.isInside = true;
                this.state = 'idle';
                // Se recuperou a coragem (distância do player), volta ao normal
                if (distToPlayer > 800 && this.health >= 20) {
                    this.behavior = 'normal';
                    this.isInside = false;
                }
            }
        } 
        else if (this.behavior === 'aggressive') {
            const currentTarget = this.target || player;
            const targetIsPlayer = (currentTarget === player);
            const targetDead = targetIsPlayer ? player.isDead : currentTarget.isDead;

            if (targetDead) {
                this.behavior = 'normal';
                this.target = null;
            } else {
                const targetWorldX = targetIsPlayer ? (player.pos.x + scrollOffset) : currentTarget.worldX;
                const distToTarget = Math.abs(this.worldX - targetWorldX);

                if (distToTarget < 500) {
                this.memoryTimer = 600; // Resetar memória (aprox 10 segundos)
                this.isInside = false;
                    const dir = targetWorldX - this.worldX;
                this.facing = dir > 0 ? 'right' : 'left';
                
                    if (distToTarget > 40) {
                    this.worldX += Math.sign(dir) * 5; // Velocidade de perseguição
                    this.state = 'walk';
                } else {
                    this.state = 'idle';
                    if (this.attackCooldown <= 0) {
                            const dmg = (this.equippedItem === 'sword' ? 10 : 2);
                            currentTarget.takeDamage(dmg, this.worldX, this);
                        this.attackCooldown = 60;
                        this.isPunching = true;
                        setTimeout(() => this.isPunching = false, 200);
                    }
                }
                } else {
                    if (this.memoryTimer > 0) this.memoryTimer--;
                    else { this.behavior = 'normal'; this.target = null; }
                }
            }
        }
        else if (isNight) {
            // Lógica de ir para casa (Noite ou fugindo do jogador)
            const distToHome = this.homeX - this.worldX;
            if (Math.abs(distToHome) > 5) {
                this.worldX += Math.sign(distToHome) * (this.memoryOfPlayer ? 6 : 2);
                this.state = 'walk';
                this.facing = distToHome > 0 ? 'right' : 'left';
                this.isInside = false;
            } else {
                this.isInside = true;
                this.state = 'idle';
            }
        } else {
            // Lógica de dia normal
            this.isInside = false;
            this.behavior = 'normal'; // Acalma se o jogador sumir
            if (this.talkingTimer > 0) {
                this.state = 'talking';
                this.talkingTimer--;
            } else {
                this.state = 'walk';
                
                // Movimentação livre: NPCs podem ir para qualquer lugar
                if (Math.random() < 0.005) { // Chance pequena de mudar de direção aleatoriamente
                    this.velX *= -1;
                }

                this.worldX += this.velX;
                this.facing = this.velX > 0 ? 'right' : 'left';
                
                // Lógica de conversa melhorada com Cooldown
                npcs.forEach(other => {
                    if (other !== this && !other.isInside && !other.isDead && 
                        this.talkCooldown <= 0 && other.talkCooldown <= 0 &&
                        Math.abs(this.worldX - other.worldX) < 60) {
                        
                        if (Math.random() < 0.02) {
                            this.talkingTimer = 150; // Conversam por 150 frames
                            other.talkingTimer = 150;
                            this.talkCooldown = 800; // Só conversam de novo após 800 frames (~13 seg)
                            other.talkCooldown = 800;
                            
                            this.facing = this.worldX < other.worldX ? 'right' : 'left';
                            other.facing = other.worldX < this.worldX ? 'right' : 'left';
                        }
                    }
                });
            }
        }

        if (this.attackCooldown > 0) this.attackCooldown--;
        if (this.talkCooldown > 0) this.talkCooldown--;

        if (this.hitTimer > 0) this.hitTimer--;

        // LIMITADOR DE MAPA: Impede que o NPC saia pelo canto esquerdo (evita ficar preso no 0,0)
        if (this.worldX < 0) this.worldX = 0;

        this.renderNPC(zombieClass, patternClass, holdingItemClass);
    }

    // Centralizei a renderização para evitar repetição e bugs de visibilidade
    renderNPC(zombieClass, patternClass, holdingItemClass) {
        const screenX = this.worldX - scrollOffset;
        const screenY = canvas.height - this.hitboxHeight - 40;

        this.element.className = `character ${this.gender} ${zombieClass} ${patternClass} ${holdingItemClass} ${this.state} ${this.behavior} ${this.facing === 'left' ? 'facing-left' : ''} ${this.hitTimer > 0 ? 'hit-flash' : ''}`;
        this.element.style.left = `${screenX}px`;
        this.element.style.top = `${screenY}px`;
        
        // Esconde se estiver dentro de casa ou MUITO longe da tela (aumentado para 1000px para persistência)
        this.element.style.display = (this.isInside || screenX < -1000 || screenX > canvas.width + 1000) ? 'none' : 'block';
    }

    renderDead() {
        const screenX = this.worldX - scrollOffset;
        const screenY = canvas.height - this.hitboxHeight - 40;
        const zombieClass = this.isZombie ? 'zombie' : '';
        this.element.className = `character dead ${this.gender} ${zombieClass} ${this.facing === 'left' ? 'facing-left' : ''} ${this.hitTimer > 0 ? 'hit-flash' : ''}`;
        this.element.style.left = `${screenX}px`;
        this.element.style.top = `${screenY}px`;
        this.element.style.display = (screenX < -100 || screenX > canvas.width + 100) ? 'none' : 'block';
        if (this.hitTimer > 0) this.hitTimer--;
    }
}

// Setup Death Screen
function setupDeathScreen() {
    const div = document.createElement('div');
    div.id = 'death-screen';
    div.innerHTML = `
        <h1>VOCÊ MORREU</h1>
        <button onclick="player.respawn()" class="btn-menu back" style="margin-top: 20px;">RESPAWN</button>
    `;
    document.body.appendChild(div);
}
setupDeathScreen();

// Setup Menu UI (Dynamic buttons will be added by updateMainMenuButtons)
function setupMenus() {
    const overlay = document.createElement('div');
    overlay.id = 'menu-overlay';
    overlay.innerHTML = `
        <div id="screen-main" class="menu-screen active">
            <h1>WEB GAME RPG</h1>
            <div id="main-menu-buttons">
                <!-- Buttons will be dynamically inserted here -->
            </div>
            <button class="btn-menu secondary" onclick="switchScreen('screen-avatar')">AVATAR</button>
            <button class="btn-menu secondary" onclick="switchScreen('screen-account')">ACCOUNT</button>
        </div>
        <div id="screen-avatar" class="menu-screen">
            <h2>CUSTOMIZAR AVATAR</h2>
            <div class="avatar-preview">
                <div id="avatar-render" class="character idle">
                    <div class="upper-part">
                        <div class="head"><div class="hair"></div></div>
                        <div class="torso"></div>
                    </div>
                    <div class="leg leg-l"><div class="foot"></div></div><div class="leg leg-r"><div class="foot"></div></div>
                </div>
            </div>
            <div class="option-row">
                <span class="option-label">Altura</span>
                <select id="sel-height" onchange="playerCustomization.height = this.value; updatePreview()">
                    <option value="medium">Médio</option>
                    <option value="low">Baixo</option>
                    <option value="high">Alto</option>
                </select>
            </div>
            <div class="option-row">
                <span class="option-label">Gênero</span>
                <select id="sel-gender" onchange="playerCustomization.gender = this.value; updateGenderUI(); updatePreview()">
                    <option value="male">Masculino</option>
                    <option value="female">Feminino</option>
                </select>
            </div>
            <div class="option-row">
                <span class="option-label">Cabelo</span>
                <select id="sel-hair" onchange="playerCustomization.hairType = this.value; updatePreview()">
                    <option value="hair-short">Curto</option>
                    <option value="hair-shoulder">Por Cima do Ombro</option>
                    <option value="hair-bun">Coque</option>
                    <option value="hair-ponytail">Rabo de Cavalo</option>
                </select>
            </div>
            <div class="option-row">
                <span class="option-label">Cores (Pele, Camisa/Vestido, Cabelo)</span>
                <div class="custom-grid" id="skin-colors"></div>
            </div>
            <div id="pants-color-row" class="option-row" style="display: block;">
                <span class="option-label">Cor da Calça</span>
                <div class="custom-grid" id="pants-colors-grid"></div>
            </div>
            <div id="dress-options-row" class="option-row" style="display: none; flex-direction: column; gap: 10px;">
                <span class="option-label">Padrão do Vestido</span>
                <select id="sel-pattern" onchange="playerCustomization.dressPattern = this.value; updatePreview()">
                    <option value="solid">Sólido</option>
                    <option value="flowers">Floral</option>
                    <option value="dots">Pontinhos</option>
                    <option value="stripes">Listras</option>
                </select>
            </div>
            <button class="btn-menu" onclick="window.saveAvatarConfig()">CONFIRMAR E SALVAR</button>
        </div>
        <div id="screen-account" class="menu-screen">
            <h2>CONTA E PROGRESSO</h2>
            <div class="account-form">
                <input type="text" id="acc-user" placeholder="Usuário">
                <input type="password" id="acc-pass" placeholder="Senha">
                <button class="btn-menu" onclick="window.loadAccount()">LOGIN / CARREGAR</button>
                <button class="btn-menu secondary" id="btn-save-account" onclick="window.saveAccount()">REGISTRAR / SALVAR</button>
            </div>
            <button class="btn-menu back" id="btn-logout" onclick="window.logout()" style="display: none; background: #d84315;">SAIR DA CONTA (LOGOUT)</button>
            <button class="btn-menu back" onclick="switchScreen('screen-main')">VOLTAR</button>
        </div>
    `;
    document.body.appendChild(overlay);
    
    // Preenche as cores no grid
    const grid = document.getElementById('skin-colors');
    const categories = [
        { list: skinColors, prop: 'skinColor' },
        { list: shirtColors, prop: 'shirtColor' },
        { list: hairColors, prop: 'hairColor' }
    ];
    categories.forEach(cat => {
        cat.list.forEach(color => {
            const div = document.createElement('div');
            div.className = 'color-sq';
            div.style.background = color;
            div.onclick = () => { 
                playerCustomization[cat.prop] = color; 
                // Requisito: mudar camisa muda o vestido no feminino
                if (playerCustomization.gender === 'female' && cat.prop === 'shirtColor') {
                    playerCustomization.dressColor = color;
                }
                updatePreview(); 
            };
            grid.appendChild(div);
        });
    });

    // Preenche cores de calça
    const pantsGrid = document.getElementById('pants-colors-grid');
    pantsColors.forEach(color => {
        const div = document.createElement('div');
        div.className = 'color-sq';
        div.style.background = color;
        div.onclick = () => { playerCustomization.pantsColor = color; updatePreview(); };
        pantsGrid.appendChild(div);
    });

    // Preenche cores de vestido (estas serão para o grid de cores do vestido)
    const grid2 = document.getElementById('skin-colors');
    const dressGrid = document.createElement('div');
    dressGrid.id = 'dress-colors-grid';
    dressGrid.className = 'custom-grid';
    dressGrid.style.display = 'none';
    dressGrid.style.marginTop = '10px';

    updateMainMenuButtons(); // Initial call to set up buttons
}

function updateMainMenuButtons() {
    const mainMenuButtonsContainer = document.getElementById('main-menu-buttons');
    const btnLogout = document.getElementById('btn-logout');
    const btnSaveAccount = document.getElementById('btn-save-account');

    if (!mainMenuButtonsContainer) return;

    mainMenuButtonsContainer.innerHTML = ''; // Clear existing buttons

    if (currentUser) {
        // Usuário Logado
        const continueBtn = document.createElement('button');
        continueBtn.className = 'btn-menu';
        continueBtn.innerText = 'CONTINUAR';
        continueBtn.onclick = window.continueGame;
        mainMenuButtonsContainer.appendChild(continueBtn);

        const newGameBtn = document.createElement('button');
        newGameBtn.className = 'btn-menu secondary';
        newGameBtn.innerText = 'NOVO JOGO';
        newGameBtn.onclick = window.startNewGame;
        mainMenuButtonsContainer.appendChild(newGameBtn);

        if (btnLogout) btnLogout.style.display = 'block';
        if (btnSaveAccount) btnSaveAccount.innerText = 'SALVAR PROGRESSO';
    } else {
        // Usuário Deslogado
        const newGameBtn = document.createElement('button');
        newGameBtn.className = 'btn-menu';
        newGameBtn.innerText = 'JOGAR'; // Aparece apenas JOGAR se não estiver logado
        newGameBtn.onclick = window.startNewGame;
        mainMenuButtonsContainer.appendChild(newGameBtn);

        if (btnLogout) btnLogout.style.display = 'none';
        if (btnSaveAccount) btnSaveAccount.innerText = 'REGISTRAR / SALVAR';
    }
}
setupMenus();

function setupInventoryUI() {
    const inv = document.createElement('div');
    inv.id = 'inventory-overlay';
    inv.innerHTML = `
        <div class="inventory-tabs">
            <button id="btn-tab-inv" class="tab-btn active" onclick="setInventoryTab('items')">Inventário</button>
            <button id="btn-tab-craft" class="tab-btn" onclick="setInventoryTab('craft')">Fabricar</button>
        </div>
        <div id="inventory-content"></div>
        <p style="font-size: 10px; color: #888; margin-top: 10px;">Pressione E para fechar</p>
    `;
    document.getElementById('game-container').appendChild(inv);
}
setupInventoryUI();

// Inicializa UI de Vida
function setupHealthUI() {
    const container = document.createElement('div');
    container.id = 'health-bar';
    for (let i = 0; i < 10; i++) {
        const heart = document.createElement('div');
        heart.className = 'heart';
        heart.innerHTML = `<div class="heart-fill" id="heart-${i}"></div>`;
        container.appendChild(heart);
    }
    document.getElementById('game-container').appendChild(container);
}

function updateHealthUI(hp) {
    for (let i = 0; i < 10; i++) {
        const fill = document.getElementById(`heart-${i}`);
        const heartValue = Math.max(0, Math.min(10, hp - (i * 10)));
        fill.style.height = `${(heartValue / 10) * 100}%`;
    }
}

setupHealthUI();
updateHealthUI(100);

function setupMobileUI() {
    const ui = document.createElement('div');
    ui.id = 'mobile-ui';
    ui.innerHTML = `
        <div id="left-controls">
            <div class="mobile-btn" id="mbtn-left">←</div>
            <div class="mobile-btn" id="mbtn-right">→</div>
        </div>
        <div id="right-controls">
            <div class="right-row">
                <div class="mobile-btn" id="mbtn-inv" style="font-size: 24px;">🎒</div>
                <div class="mobile-btn" id="mbtn-jump">↑</div>
            </div>
            <div class="mobile-btn" id="mbtn-attack" style="width: 85px; height: 85px; font-size: 40px;">👊</div>
        </div>
        <div style="position: absolute; top: 20px; right: 140px;">
            <div class="mobile-btn" id="mbtn-pause" style="width: 50px; height: 50px; font-size: 20px;">⏸️</div>
        </div>
    `;
    document.getElementById('game-container').appendChild(ui);

    // Mapeamento de controles de movimento
    const bindKey = (id, key) => {
        const el = document.getElementById(id);
        el.addEventListener('touchstart', (e) => { e.preventDefault(); keys[key].pressed = true; });
        el.addEventListener('touchend', (e) => { e.preventDefault(); keys[key].pressed = false; });
    };

    bindKey('mbtn-left', 'a');
    bindKey('mbtn-right', 'd');
    bindKey('mbtn-jump', 'w');

    // Botão de Ataque
    document.getElementById('mbtn-attack').addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (gameState === 'playing' && player) player.attack();
    });

    // Botão de Inventário
    document.getElementById('mbtn-inv').addEventListener('touchstart', (e) => {
        e.preventDefault();
        toggleInventory();
    });

    // Botão de Pause (Voltar ao Menu)
    document.getElementById('mbtn-pause').addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (gameState === 'playing') {
            gameState = 'menu';
            document.getElementById('menu-overlay').style.display = 'flex';
            switchScreen('screen-main');
        }
    });
}

// Inicializa a interface mobile
setupMobileUI();

function updateWeather(progress) {
    const arcHeight = canvas.height * 0.7; // Altura do arco do sol/lua
    const startY = canvas.height * 0.9;    // Ponto inicial Y (abaixo do horizonte)

    // Sky color interpolation
    if (progress < 0.0208) { // 05:00 às 05:30 -> Alaranjado do nascer do sol
        currentSkyColor = sunriseSky;
    } else if (progress < 0.0417) { // 05:30 às 06:00 -> Transição para o azul
        currentSkyColor = lerpColor(sunriseSky, daySky, (progress - 0.0208) / 0.0209);
    } else if (progress < 0.5) { // 06:00 às 17:00 -> Dia pleno
        currentSkyColor = daySky;
    } else if (progress < 0.5417) { // 17:00 às 18:00 -> Entardecer (Azul para Laranja)
        currentSkyColor = lerpColor(daySky, sunsetSky, (progress - 0.5) / 0.0417);
    } else if (progress < 0.5833) { // 18:00 às 19:00 -> Crepúsculo (Laranja para Noite)
        currentSkyColor = lerpColor(sunsetSky, nightSky, (progress - 0.5417) / 0.0416);
    } else { // 19:00 em diante -> Noite
        currentSkyColor = nightSky;
    }

    // Brilho ambiente
    if (progress < 0.0417) { // Madrugada até 06:00
        ambientBrightness = 0.4 + (progress / 0.0417) * 0.6;
    } else if (progress < 0.5) { // Dia (06:00 às 17:00)
        ambientBrightness = 1.0;
    } else if (progress < 0.5833) { // Escurece entre 17:00 e 19:00
        ambientBrightness = 1.0 - ((progress - 0.5) / 0.0833) * 0.6;
    } else { // Noite (19:00 em diante)
        ambientBrightness = 0.4;
    }

    if (progress < 0.5417) { // Sol visível até as 18:00
        currentSunMoonColor = sunColor;
        const subProgress = progress / 0.5417;
        sunX = canvas.width * 0.1 + (canvas.width * 0.8) * subProgress;
        sunY = startY - arcHeight * Math.sin(Math.PI * subProgress);
        moonX = -100; // Hide moon
        moonY = -100;
    } else if (progress >= 0.5625) { // Lua nasce às 18:30
        currentSunMoonColor = moonColor;
        const subProgress = (progress - 0.5625) / (1 - 0.5625);
        moonX = canvas.width * 0.1 + (canvas.width * 0.8) * subProgress;
        moonY = startY - arcHeight * Math.sin(Math.PI * subProgress);
        sunX = -100; // Hide sun
        sunY = -100;
    } else { // Breve intervalo entre 18:00 e 18:30 (ambos abaixo do horizonte)
        sunX = -100;
        sunY = -100;
        moonX = -100;
        moonY = -100;
    }

    // Atualiza o brilho dos personagens (DOM)
    document.documentElement.style.setProperty('--brightness', ambientBrightness);
}

// 5. ESTRELAS
class Star {
    constructor() {
        this.xPercent = Math.random();
        this.yPercent = Math.random() * 0.6; // No topo 60% do céu
        this.size = 1 + Math.random() * 2;
        this.blinkSpeed = 0.002 + Math.random() * 0.005;
        this.phase = Math.random() * Math.PI * 2;
    }
    draw(opacity) {
        // Efeito de piscar usando seno
        const flicker = (Math.sin(performance.now() * this.blinkSpeed + this.phase) + 1) / 2;
        ctx.fillStyle = `rgba(255, 255, 255, ${opacity * flicker})`;
        ctx.fillRect(this.xPercent * canvas.width, this.yPercent * canvas.height, this.size, this.size);
    }
}

// Initial setup of layers
const layers = [
    new MountainLayer('#1B3022', 0.2, 80, 60), // Terrenos no horizonte (mais lento)
    new WaterLayer('#0D47A1', 0.5, 20, 40), // Linha de água azul escuro
    new Layer('#2E7D32', 1, 40, 0),             // Chão/Grama frontal (mais rápido)
];

const sceneryItems = [];
const npcs = [];
const animals = [];
const smokeParticles = [];
const stars = [];

// Gerador de estrelas (bem espalhadas)
for (let i = 0; i < 200; i++) {
    stars.push(new Star());
}

let lastGeneratedX = 0;

// Função auxiliar para gerar árvores em um determinado intervalo
function generateTrees(startX, endX, density = 1, forcedType = null) {
    let currentX = startX;
    const types = ['pine', 'cherry', 'round', 'bush'];
    const chosenType = forcedType || types[Math.floor(Math.random() * types.length)];
    
    while (currentX < endX) {
        const treeWidth = 40; // Largura aproximada de uma árvore
        const minSpacing = 50 / density;
        const maxSpacing = 150 / density;
        const spacing = minSpacing + Math.random() * (maxSpacing - minSpacing);
        
        sceneryItems.push(new Scenery(currentX, 'tree', {
            treeType: chosenType,
            trunkHeight: 50 + Math.random() * 70 // Altura variada
        }));
        currentX += treeWidth + spacing;
    }
}

function generateNextBiome() {
    const rand = Math.random();
    const startX = lastGeneratedX;
    let biomeWidth = 1000 + Math.random() * 1500;

    if (rand < 0.3) { 
        // --- BIOMA DE VILA ---
        // Vilas agora usam apenas Arbustos (bush) para paisagismo, sem misturar árvores grandes
        let villageCurrentX = startX + 100;
                let numHouses = Math.floor(Math.random() * 3) + 1; // 1 a 3 casas por bloco de vila
    
                for (let i = 0; i < numHouses; i++) {
                    const houseWidth = 220 + Math.random() * 80;
                    const house = new Scenery(villageCurrentX, 'house', {
                        floors: Math.floor(Math.random() * 3) + 1,
                        width: houseWidth,
                        color: ['#5D4037', '#455A64', '#263238', '#546E7A'][Math.floor(Math.random() * 4)],
                        roofColor: '#3E2723',
                        hasChimney: Math.random() > 0.4 // 60% de chance de ter chaminé
                    });
                    sceneryItems.push(house);
                    const doorX = Math.floor(villageCurrentX + (houseWidth / 2));
                    
                    const numNpcs = Math.floor(Math.random() * 2) + 2;
                    for (let j = 0; j < numNpcs; j++) {
                        npcs.push(new NPC(doorX, doorX));
                    }
                    villageCurrentX += houseWidth + 150;
                }
        generateTrees(startX, villageCurrentX + 200, 0.4, 'bush');
        lastGeneratedX = villageCurrentX + 300;
    } else {
        // --- BIOMA DE FLORESTA ---
        // Escolhe UM tipo de árvore para toda esta floresta (não misturado)
        const forestTypes = ['pine', 'cherry', 'round'];
        const chosenType = forestTypes[Math.floor(Math.random() * forestTypes.length)];
        generateTrees(startX, startX + biomeWidth, 1.5 + Math.random(), chosenType);
        
        // Spawn de animais na floresta
        const numAnimals = Math.floor(Math.random() * 3) + 1;
        for(let i=0; i<numAnimals; i++) {
            const animalX = startX + Math.random() * biomeWidth;
            const type = Math.random() > 0.4 ? 'sheep' : 'rabbit';
            animals.push(new Animal(animalX, type));
        }
        lastGeneratedX = startX + biomeWidth;
    }
}

function generateInitialWorld() {
    // Reseta o estado global de geração
    sceneryItems.length = 0;
    npcs.forEach(n => n.element.remove());
    npcs.length = 0;
    lastGeneratedX = 0;

    // Gera os primeiros 3000px de mundo para começar
    while (lastGeneratedX < 3000) {
        generateNextBiome();
    }
}

// Inicializa o jogador antes de tudo para garantir que os botões do menu funcionem
player = new Player();

generateInitialWorld(); // Initial world generation

const birds = [new Bird(), new Bird(), new Bird()];

// Auto-login corrigido para não causar conflito
const savedUser = window.localStorage.getItem('lastLoggedInUser');
const savedPass = window.localStorage.getItem('lastLoggedInPass');

// Aplica a customização inicial (seja a padrão ou a carregada pelo auto-login)
if (savedUser && savedPass) {
    doAccountLoad(savedUser, savedPass, true);
}
player.applyCustomization(playerCustomization);

// Garante que a posição inicial do elemento DOM seja definida
player.element.style.left = `${player.pos.x}px`;
player.element.style.top = `${player.pos.y}px`;

// Loop de Jogo
function animate() {
    requestAnimationFrame(animate);
    if (gameState !== 'playing') return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Update time and weather
    const elapsedTime = performance.now() - startTime;
    dayProgress = (elapsedTime % dayDuration) / dayDuration;
    
    // --- 1. ATUALIZAÇÃO DE ESTADO (LÓGICA) ---
    // O Player deve ser o primeiro a atualizar para definir o scrollOffset do frame atual
    player.update();

    // --- GERAÇÃO INFINITA ---
    // Se o player estiver a menos de 2000px do fim do que foi gerado, gera mais um bioma
    if ((player.pos.x + scrollOffset) + canvas.width > lastGeneratedX - 2000) {
        generateNextBiome();
    }

    // Cleanup dead NPCs after 24h (one full day cycle)
    for (let i = npcs.length - 1; i >= 0; i--) {
        const npc = npcs[i];
        if (npc.isDead && npc.deathTime !== null && elapsedTime - npc.deathTime > dayDuration) {
            npc.element.remove();
            npcs.splice(i, 1);
        }
    }
    
    // Cleanup dead animals
    for (let i = animals.length - 1; i >= 0; i--) {
        const animal = animals[i];
        animal.update();
        if (animal.isDead && animal.deathTime !== null && elapsedTime - animal.deathTime > dayDuration) {
            animal.element.remove();
            animals.splice(i, 1);
        }
    }

    updateWeather(dayProgress);

    // Atualizar Relógio 24h (Mapeia 0.0 para 06:00)
    const totalMinutesInDay = 24 * 60;
    const currentMinutes = (dayProgress * totalMinutesInDay + 5 * 60) % totalMinutesInDay;
    const hours = Math.floor(currentMinutes / 60);
    const minutes = Math.floor(currentMinutes % 60);
    const clockStr = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    document.getElementById('clock').innerText = clockStr;

    // Lógica de Spawn de Zumbis (Apenas à noite e longe do centro da vila se possível)
    if ((hours >= 21 || hours < 4) && Math.random() < 0.005 && npcs.filter(n => n.isZombie && !n.isDead).length < 6) {
        const spawnSide = Math.random() > 0.5 ? 1 : -1;
        const spawnX = (player.pos.x + scrollOffset) + (spawnSide * (canvas.width / 2 + 800));
        const zombie = new NPC(spawnX, spawnX, { isZombie: true });
        zombie.behavior = 'aggressive';
        zombie.element.style.setProperty('--color-skin', zombieSkinColors[Math.floor(Math.random() * zombieSkinColors.length)]);
        npcs.push(zombie);
    }

    // --- 2. RENDERIZAÇÃO (DESENHO) ---
    // Set canvas background based on time of day
    canvas.style.backgroundColor = currentSkyColor;

    // Desenhar elementos de ambiente
    ctx.fillStyle = currentSunMoonColor;
    ctx.beginPath();
    ctx.arc(sunX, sunY, currentSunMoonRadius, 0, Math.PI * 2);
    ctx.arc(moonX, moonY, currentSunMoonRadius, 0, Math.PI * 2); // Desenha a lua (escondida se o sol estiver visível)
    ctx.fill();

    // Desenhar estrelas (visíveis apenas quando escurece)
    const starVisibility = Math.max(0, (1 - ambientBrightness) * 2 - 0.5);
    if (starVisibility > 0) {
        stars.forEach(star => star.draw(starVisibility));
    }

    // 1. Atualizar e Desenhar camadas de fundo
    layers.forEach(layer => {
        layer.update();
        layer.draw();
    });
    
    // Desenhar cenário estático
    sceneryItems.forEach(item => item.draw());

    // Atualizar e desenhar fumaça
    for (let i = smokeParticles.length - 1; i >= 0; i--) {
        smokeParticles[i].update();
        smokeParticles[i].draw();
        if (smokeParticles[i].size < 0.5 || smokeParticles[i].opacity <= 0) {
            smokeParticles.splice(i, 1);
        }
    }

    // Atualizar pássaros
    birds.forEach(bird => bird.update());
    
    // 4. Camada de Escuridão do Mundo (Canvas)
    // Criamos um tom azulado/escuro sobre o cenário
    ctx.fillStyle = `rgba(0, 0, 50, ${1 - ambientBrightness})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 4. Atualizar NPCs (Lógica e DOM)
    npcs.forEach(npc => npc.update(npcs));
}

// Controles
window.addEventListener('keydown', (e) => {
    if (gameState !== 'playing' || !e.key) return;
    
    const key = e.key.toLowerCase(); // Normaliza para evitar problemas com Shift/Caps Lock
    if (key === 'd') keys.d.pressed = true;
    if (key === 'a') keys.a.pressed = true;
    if (key === 'w') keys.w.pressed = true;
    if (key === 's') keys.s.pressed = true;
    if (key === 'shift') keys.shift.pressed = true;
    if (key === 'e') toggleInventory();
    
    // Ataque permanece no evento para não repetir frames sem querer
    if (key === ' ' || key === 'f') player.attack(); 
});

window.addEventListener('keyup', (e) => {
    if (!e.key) return;
    const key = e.key.toLowerCase();
    if (key === 'd') keys.d.pressed = false;
    if (key === 'a') keys.a.pressed = false;
    if (key === 'w') keys.w.pressed = false;
    if (key === 's') keys.s.pressed = false;
    if (key === 'shift') keys.shift.pressed = false;
});

animate();