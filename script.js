const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Altura lógica fixa para garantir performance. A largura se adapta ao aspecto da tela.
const LOGICAL_HEIGHT = 720;

// Global weather variables
const dayDuration = 300000; // 5 minutes for a full day-night cycle
let startTime = performance.now();
let dayProgress = 0; // 0 to 1, representing progress through the day

let lastFrameTime = performance.now(); // Para calcular o tempo entre frames
let timeScale = 1.0; // 1.0 para velocidade normal, 2.0 para 2x mais rápido
let sunX = -100, sunY = -100, moonX = -100, moonY = -100;
let vScrollOffset = 0; // Controla o foco vertical da câmera (scroll vertical)
let currentSkyColor = '#87CEEB';
let currentGroundColor = '#2E7D32';
let currentMountainColor = '#1B3022';
let currentSunMoonColor = '#FFEB3B';
let ambientBrightness = 1;
const currentSunMoonRadius = 30;

// Variáveis de Clima
let weatherType = 'clear'; // 'clear', 'rain', 'sandstorm', 'snow'
let weatherIntensity = 0;   // 0 a 1 (para transições suaves)
let targetWeatherIntensity = 0;
let weatherTimer = 0;
let thunderFlash = 0;       // Controla o brilho do trovão
const rainParticles = [];
const sandParticles = [];
const snowParticles = [];

// Global variables for current user and password
// Estados do Sistema de Menus
let gameState = 'menu'; // menu, playing
let currentUser = null;
let currentPass = null;
let isMultiplayer = false;
let currentPlayerCustomizing = 1; // 1 ou 2

let playerCustomization = {
    bodyType: 'slender', // 'thin', 'slender', 'large'
    height: 'medium',
    gender: 'male', // 'male' ou 'female'
    skinColor: '#C2D9C2',
    shirtColor: '#7A9BA3',
    pantsColor: '#5B6D8A',
    hairColor: '#8A5A71',
    hairType: 'hair-short'
};

let player2Customization = JSON.parse(JSON.stringify(playerCustomization));

let player; // Declaração global para visibilidade
let player2; // Segundo jogador

let currentInventoryTab = 'items'; // 'items' ou 'craft'

// Opções de Cores
const skinColors = ['#86bbc9', '#D2B48C', '#8D5524', '#C68642', '#E0AC69', '#F1C27D', '#FFDBAC', '#4B2511', '#3C2E28', '#EBD3C5', '#FAD7A0', '#F5CBA7', '#E5B48C', '#e6d48c', '#a279ec'];
const shirtColors = ['#7A9BA3', '#FF5722', '#4CAF50', '#2196F3', '#9C27B0', '#FFEB3B', '#283521', '#607D8B', '#E91E63', '#FFFFFF', '#FFC107', '#00BCD4', '#E91E63', '#673AB7', '#FF9800'];
const pantsColors = ['#5B6D8A', '#333333', '#4E342E', '#2E7D32', '#1565C0', '#455A64', '#000000', '#546E7A', '#D84315', '#37474F', '#7B1FA2', '#C2185B', '#FBC02D', '#795548', '#3F51B5'];
const hairColors = ['#8A5A71', '#4B2511', '#000000', '#FFFFFF', '#FFD700', '#FF4500', '#808080', '#A52A2A', '#ff9100', '#556B2F', '#6D4C41', '#6b1f05', '#757575', '#FFEB3B', '#D84315'];
const dressColors = ['#E84393', '#FF69B4', '#FFB6D9', '#9C27B0', '#FFC0CB', '#FF1493', '#DA70D6', '#FF8C00', '#FFD700', '#FF6347', '#FFFFFF', '#4CAF50', '#8BC34A', '#FFEB3B', '#FF4081', '#9C27B0', '#009688'];
const zombieSkinColors = ['#4CAF50', '#81C784', '#2E7D32', '#1B5E20', '#A5D6A7', '#388E3C'];
const dressPatterns = ['solid', 'flowers', 'dots', 'stripes'];

const maleHairs = [
    'hair-short', 'hair-bald', 'hair-mohawk', 'hair-spike', 'hair-bowl', 'hair-messy', 'hair-afro', 'hair-side', 'hair-flat', 'hair-military',
    'hair-undercut', 'hair-pompadour', 'hair-slicked', 'hair-surfer', 'hair-dreads', 'hair-topknot', 'hair-buzz', 'hair-shaggy', 'hair-mullet', 'hair-monk',
    'hair-short', 'hair-bald', 'hair-mohawk', 'hair-spike', 'hair-bowl', 'hair-messy', 'hair-afro', 'hair-side', 'hair-flat', 'hair-military' // Duplicados para mais opções
];
const femaleHairs = [
    'hair-shoulder', 'hair-bun', 'hair-ponytail', 'hair-long', 'hair-braids', 'hair-pigtails', 'hair-bob', 'hair-curly', 'hair-waves', 'hair-ribbon',
    'hair-pixie', 'hair-fringe', 'hair-beehive', 'hair-side-braid', 'hair-double-bun', 'hair-half-up', 'hair-asymmetric', 'hair-mohawk-f', 'hair-crown-braid', 'hair-bald-f',
    'hair-shoulder', 'hair-bun', 'hair-ponytail', 'hair-long', 'hair-braids', 'hair-pigtails', 'hair-bob', 'hair-curly', 'hair-waves', 'hair-ribbon' // Duplicados para mais opções
];

window.switchScreen = function(screenId) {
    document.querySelectorAll('.menu-screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
    if(screenId === 'screen-avatar') updatePreview();
}

function updatePreview() {
    const config = currentPlayerCustomizing === 1 ? playerCustomization : player2Customization;
    const preview = document.getElementById('avatar-render');
    if (!preview) return;

    const h = config.height === 'low' ? {t:6, l:6} : (config.height === 'high' ? {t:10, l:10} : {t:8, l:8});
    
    // Lógica de largura baseada no Body Type
    let bodyMetrics = { w: 8, x: 2 };
    if (config.bodyType === 'thin') bodyMetrics = { w: 6, x: 3 };
    if (config.bodyType === 'large') bodyMetrics = { w: 10, x: 1 };

    preview.style.setProperty('--w-torso', bodyMetrics.w);
    preview.style.setProperty('--x-torso', bodyMetrics.x);
    preview.style.setProperty('--x-arm-r', bodyMetrics.w);
    preview.style.setProperty('--x-hand', bodyMetrics.w + 1);
    
    preview.style.setProperty('--color-skin', config.skinColor);
    preview.style.setProperty('--color-hair', config.hairColor);
    preview.style.setProperty('--h-torso', h.t);
    preview.style.setProperty('--h-legs', h.l);
    preview.style.setProperty('--h-arms', h.t + 2);
    
    // Determina se é vestido ou camiseta/calça
    const gender = config.gender || 'male';
    if (gender === 'female') {
        preview.style.setProperty('--color-dress', config.shirtColor);
    } else {
        preview.style.setProperty('--color-shirt', config.shirtColor);
        preview.style.setProperty('--color-pants', config.pantsColor);
    }
    
    // Atualiza o cabelo via CSS no Preview
    const hairEl = preview.querySelector('.hair');
    if (hairEl) hairEl.className = 'hair ' + (config.hairType || 'hair-short');
    
    // Aplica classe de gênero
    preview.classList.remove('male', 'female');
    preview.classList.add(gender);
    
    // Se é mulher, aplica padrão do vestido
    if (gender === 'female') {
        preview.classList.remove('solid', 'flowers', 'dots', 'stripes');
        preview.classList.add(config.dressPattern || 'solid');
    }
    // Correção: Garantir que o label existe antes de atualizar
    const label = document.querySelector('#p-custom-label');
    if (label) label.innerText = `Editando: Jogador ${currentPlayerCustomizing}`;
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
            dayProgress: dayProgress, // Salva o progresso exato do dia (ex: 0.54 para 18h)
            hp: player.health, 
            inventory: player.inventory,
            equippedItem: player.equippedItem, // Salva o item equipado do player
            world: {
                lastGeneratedX: lastGeneratedX,
                biomeRegions: biomeRegions,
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
                    isZombie: n.isZombie,
                    isWitch: n.isWitch,
                    health: n.health,
                    isDead: n.isDead,
                    deathTime: n.deathTime,
                    speedMultiplier: n.speedMultiplier,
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
                    },
                    profession: n.profession,
                    woodCount: n.woodCount
                })),
                animals: animals.map(a => ({
                    worldX: a.worldX,
                    type: a.type,
                    health: a.health
                })),
                golems: golems.map(g => ({
                    worldX: g.worldX,
                    hp: g.hp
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
            dayProgress = data.progress.dayProgress || 0; // Restaura a hora exata do mundo
            player.health = data.progress.hp;
            player.inventory = data.progress.inventory || Array(16).fill(null);
            player.equippedItem = data.progress.equippedItem || null; // Carrega o item equipado do player
            
            if (data.progress.world) {
                restoreWorld(data.progress.world);
            }
            playerCustomization.bodyType = data.custom.bodyType || 'slender';

            // Resetar estado de morte caso o HP carregado seja > 0
            if (player.health > 0) {
                player.isDead = false;
                document.body.classList.remove('game-over-active');
                document.getElementById('death-screen-1').style.display = 'none';
            }

            currentUser = user;
            currentPass = pass;
            localStorage.setItem('lastLoggedInUser', user); // Persist user for auto-login
            localStorage.setItem('lastLoggedInPass', pass); // Persist pass for auto-login
            updateHealthUI(player);
            syncMenuWithData(); // Nova função para atualizar os selects
            updatePreview();    // Atualiza o bonequinho no menu de avatar
            if (player) player.applyCustomization(playerCustomization); // Aplica visual ao jogador imediatamente
            updateInventoryUI(player);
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
        bodyType: 'slender',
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
    player.inventory = Array(16).fill(null);
    scrollOffset = 0;
    player.reset(); // Reset player visual and stats
    
    // Regenerate world to a default state
    sceneryItems.length = 0;
    npcs.forEach(n => n.element.remove());
    npcs.length = 0;
    generateInitialWorld();

    updateHealthUI(player);
    syncMenuWithData();
    updatePreview();
    updateInventoryUI(player);
    updateMainMenuButtons(); // Update menu after logout
    switchScreen('screen-main');
    alert("Você foi desconectado.");
}

function restoreWorld(worldData) {
    // Limpa o mundo atual (DOM e Arrays)
    sceneryItems.length = 0;
    [npcs, animals, golems].forEach(list => {
        list.forEach(ent => { if(ent.element) ent.element.remove(); });
        list.length = 0;
    });

    // Restaura o estado do gerador
    lastGeneratedX = worldData.lastGeneratedX || 0;
    biomeRegions.length = 0;
    if (worldData.biomeRegions) {
        worldData.biomeRegions.forEach(r => biomeRegions.push(r));
    }

    // Reconstrói cenário (incluindo estado das árvores)
    if (worldData.scenery) {
        worldData.scenery.forEach(s => {
            const item = new Scenery(s.worldX, s.type, s.options);
            item.isCut = s.isCut;
            sceneryItems.push(item);
        });
    }

    // Reconstrói NPCs com atributos visuais salvos
    if (worldData.npcs) {
        worldData.npcs.forEach(n => npcs.push(new NPC(n.worldX, n.homeX, n)));
    }

    // Reconstrói Animais e Golems
    if (worldData.animals) {
        worldData.animals.forEach(a => {
            const animal = new Animal(a.worldX, a.type);
            animal.health = a.health;
            animals.push(animal);
        });
    }
    if (worldData.golems) {
        worldData.golems.forEach(g => {
            const golem = new StoneGolem(g.worldX);
            golem.hp = g.hp;
            golems.push(golem);
        });
    }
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
    const config = currentPlayerCustomizing === 1 ? playerCustomization : player2Customization;
    const selHeight = document.getElementById('sel-height');
    const selHair = document.getElementById('sel-hair');
    const selGender = document.getElementById('sel-gender');
    const selBody = document.getElementById('sel-body');
    if (selHeight) selHeight.value = config.height;
    if (selHair) selHair.value = config.hairType;
    if (selGender) selGender.value = config.gender;
    if (selBody) selBody.value = config.bodyType;
    updateGenderUI(); // Atualiza as opções de cores baseado no gênero
}

window.switchPlayerEdit = function(num) {
    currentPlayerCustomizing = num;
    // Garante que os botões de seleção mostrem quem está ativo
    document.querySelectorAll('.btn-edit-toggle').forEach((b, i) => {
        b.style.opacity = (i + 1 === num) ? "1" : "0.5";
        b.style.border = (i + 1 === num) ? "2px solid white" : "none";
    });
    syncMenuWithData();
    updatePreview();
}

// Atualiza UI quando gênero muda
function updateGenderUI() {
    const config = currentPlayerCustomizing === 1 ? playerCustomization : player2Customization;
    const gender = config.gender;
    const pantsRow = document.getElementById('pants-color-row');
    const dressPatternRow = document.getElementById('dress-pattern-row'); // Renomeado para clareza
    const shirtLabel = document.getElementById('label-shirt-dress');
    const selHair = document.getElementById('sel-hair');

    if (gender === 'female') {
        if (pantsRow) pantsRow.style.display = 'none'; // Esconde a cor da calça
        if (dressPatternRow) dressPatternRow.style.display = 'flex'; // Mostra o padrão do vestido
        if (shirtLabel) shirtLabel.innerText = 'Cores (Pele, Vestido, Cabelo)';

        // Filtra cabelos femininos no menu
        if (selHair) {
            selHair.innerHTML = `
                ${femaleHairs.map(h => `<option value="${h}">${getHairDisplayName(h)}</option>`).join('')}
            `;
            selHair.value = config.hairType;
        }
    } else {
        if (pantsRow) pantsRow.style.display = 'block';
        if (dressPatternRow) dressPatternRow.style.display = 'none'; // Esconde o padrão do vestido
        if (shirtLabel) shirtLabel.innerText = 'Cores (Pele, Camisa, Cabelo)';

        // Filtra cabelos masculinos no menu
        if (selHair) {
            selHair.innerHTML = `
                ${maleHairs.map(h => `<option value="${h}">${getHairDisplayName(h)}</option>`).join('')}
            `;
            selHair.value = config.hairType;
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
        div.onclick = () => { (currentPlayerCustomizing === 1 ? playerCustomization : player2Customization)[property] = color; updatePreview(); };
        grid.appendChild(div);
    });
}

window.startNewGame = function(multi = false) { 
    // Reset everything to a fresh game state
    isMultiplayer = multi;
    if (!player) player = new Player(1);
    player.reset();
    
    if (isMultiplayer) {
        if (!player2) player2 = new Player(2);
        player2.reset();
        player2.applyCustomization(player2Customization);
        document.body.classList.add('multiplayer-active');
    } else if (player2) {
        player2.element.remove();
        player2 = null;
        document.body.classList.remove('multiplayer-active');
    }

    // Regenerate world (scenery and NPCs)
    sceneryItems.length = 0;
    npcs.forEach(n => n.element.remove());
    npcs.length = 0;
    generateInitialWorld(); // New function to generate world

    // Limpa o save do usuário atual apenas se for um novo jogo solo
    if (!multi && currentUser) {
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
    player.inventory = Array(16).fill(null);
    player.health = 100;
    updateHealthUI(player);
    if (isMultiplayer && player2) updateHealthUI(player2);
    updateInventoryUI(player);

    document.getElementById('menu-overlay').style.display = 'none';
    gameState = 'playing';
    // Aplica customização ao player real
    if (player) player.applyCustomization(playerCustomization);

    // Salva o estado inicial do mundo se o usuário estiver logado
    if (!multi && currentUser) window.saveAccount(true);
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
    if (player2 && isMultiplayer) player2.applyCustomization(player2Customization);
    if (currentUser) window.saveAccount(true); // Salva no banco de dados automaticamente se estiver logado

    // Se estiver no setup inicial do multiplayer, não volta pro menu, vai pro jogo
    if (isMultiplayer && gameState === 'menu') {
        window.startNewGame(true);
    } else {
        switchScreen('screen-main');
    }
}

function toggleInventory(p = player) {
    if (gameState !== 'playing' || !p) return;
    
    p.isInventoryOpen = !p.isInventoryOpen;
    const overlay = document.getElementById(`inventory-overlay-${p.id}`);
    if (overlay) overlay.classList.toggle('active', p.isInventoryOpen);
    if (p.isInventoryOpen) updateInventoryUI(p);
}

window.equipItem = function(index, pId) {
    const p = pId === 1 ? player : player2;
    const item = p.inventory[index];
    if (item && item.type === 'meat') {
        if (p.health < 100) {
            p.health = Math.min(100, p.health + 10);
            item.count--;
            if (item.count <= 0) p.inventory[index] = null;
            updateHealthUI(p);
            updateInventoryUI(p);
            if (currentUser) saveAccount(true);
        }
        return;
    }

    if (item && item.type === 'rotten_meat') {
        item.count--;
        if (item.count <= 0) p.inventory[index] = null;
        
        p.poisonTimer = 480;
        updateInventoryUI(p);
        if (currentUser) saveAccount(true);
        return;
    }

    const tools = ['sword', 'axe', 'stone_sword', 'stone_axe', 'wand', 'ice_wand', 'broom'];
    if (item && tools.includes(item.type)) {
        p.equippedItem = (p.equippedItem === item.type) ? null : item.type;
    } else {
        p.equippedItem = null;
    }
    updateInventoryUI(p);
    if (currentUser) saveAccount(true);
};

window.setInventoryTab = function(tab, pId) {
    currentInventoryTab = tab;
    updateInventoryUI(pId === 1 ? player : player2);
}

function addToInventory(p, item, count) {
    const existing = p.inventory.find(s => s && s.type === item);
    if (existing) {
        existing.count += count;
    } else {
        const emptyIndex = p.inventory.findIndex(s => s === null);
        if (emptyIndex !== -1) {
            p.inventory[emptyIndex] = { type: item, count: count };
        }
    }
    updateInventoryUI(p);
    // Salva automaticamente se estiver logado
    if (currentUser) saveAccount(true);
}

window.craftItem = function(itemId, pId) {
    const p = pId === 1 ? player : player2;
    const recipes = {
        sword: { wood: 2 },
        axe: { wood: 3 },
        stone_sword: { stone: 2 },
        stone_axe: { stone: 3 }
    };

    if (itemId === 'ice_wand') {
        const wandSlot = p.inventory.find(s => s && s.type === 'wand');
        const iceSlot = p.inventory.find(s => s && s.type === 'ice');
        
        if (wandSlot && iceSlot && iceSlot.count >= 5) {
            // Remove 1 varinha e 5 gelos
            const wIdx = p.inventory.indexOf(wandSlot);
            p.inventory[wIdx] = null;
            iceSlot.count -= 5;
            if (iceSlot.count <= 0) p.inventory[p.inventory.indexOf(iceSlot)] = null;
            
            addToInventory(p, 'ice_wand', 1);
            alert("Você forjou a Varinha de Gelo!");
        }
        return;
    }
    
    const recipe = recipes[itemId];
    const resourceType = itemId.startsWith('stone_') ? 'stone' : 'wood';
    const resourceSlot = p.inventory.find(s => s && s.type === resourceType);
    
    const cost = recipe.wood || recipe.stone;

    if (resourceSlot && resourceSlot.count >= cost) {
        resourceSlot.count -= cost;
        if (resourceSlot.count <= 0) {
            const idx = p.inventory.indexOf(resourceSlot);
            p.inventory[idx] = null;
        }
        addToInventory(p, itemId, 1);
        const itemNames = { sword: 'Espada de Madeira', axe: 'Machado de Madeira', stone_sword: 'Espada de Pedra', stone_axe: 'Machado de Pedra' };
        alert(`Você fabricou: ${itemNames[itemId]}!`);
    }
}

function updateInventoryUI(p) {
    const container = document.getElementById(`inventory-content-${p.id}`);
    if (!container) return;

    // Atualiza botões de aba
    const btnInv = document.getElementById(`btn-tab-inv-${p.id}`);
    const btnCraft = document.getElementById(`btn-tab-craft-${p.id}`);
    if(btnInv) btnInv.className = `tab-btn ${currentInventoryTab === 'items' ? 'active' : ''}`;
    if(btnCraft) btnCraft.className = `tab-btn ${currentInventoryTab === 'craft' ? 'active' : ''}`;

    if (currentInventoryTab === 'items') {
        container.innerHTML = `<div class="inventory-grid">
            ${p.inventory.map((slot, index) => `
                <div class="inventory-slot ${slot && p.equippedItem === slot.type ? 'equipped' : ''}" 
                     onclick="window.equipItem(${index}, ${p.id})">
                    ${slot ? `<canvas class="item-icon-canvas" data-type="${slot.type}" width="48" height="48"></canvas><div class="slot-count">${slot.count}</div>` : ''}
                </div>
            `).join('')}
        </div>`;
    } else {
        const woodCount = p.inventory.find(s => s && s.type === 'wood')?.count || 0;
        const stoneCount = p.inventory.find(s => s && s.type === 'stone')?.count || 0;
        const recipes = [
            { id: 'sword', name: 'Espada de Madeira', cost: 2, icon: '⚔️' },
            { id: 'axe', name: 'Machado de Madeira', cost: 3, icon: '🪓' },
            { id: 'stone_sword', name: 'Espada de Pedra', cost: 2, resource: 'stone' },
            { id: 'stone_axe', name: 'Machado de Pedra', cost: 3, resource: 'stone' }
        ];
        
        const hasWand = p.inventory.some(s => s && s.type === 'wand');
        const iceCount = p.inventory.find(s => s && s.type === 'ice')?.count || 0;

        container.innerHTML = `<div class="crafting-list">
            ${recipes.map(r => {
                const hasRes = (r.resource === 'stone' ? stoneCount : woodCount) >= r.cost;
                return `
                <div class="craft-item">
                    <div style="display:flex; align-items:center; gap:10px">
                        <canvas class="item-icon-canvas" data-type="${r.id}" width="48" height="48"></canvas>
                        <div>
                            <div>${r.name}</div>
                            <div style="font-size:10px; color:${hasRes ? '#4CAF50' : '#f44336'}">
                                Custo: ${r.cost} ${r.resource === 'stone' ? 'Pedras' : 'Madeiras'} (Você tem: ${r.resource === 'stone' ? stoneCount : woodCount})
                            </div>
                        </div>
                    </div>
                    <button class="btn-craft" ${!hasRes ? 'disabled' : ''} 
                        onclick="craftItem('${r.id}', ${p.id})">Fabricar</button>
                </div>`;
            }).join('')}
            <div class="craft-item">
                <div style="display:flex; align-items:center; gap:10px">
                    <canvas class="item-icon-canvas" data-type="ice_wand" width="48" height="48"></canvas>
                    <div>
                        <div>Varinha de Gelo</div>
                        <div style="font-size:10px; color:${(hasWand && iceCount >= 5) ? '#4CAF50' : '#f44336'}">
                            Custo: 1 Varinha + 5 Gelos (Você tem: ${hasWand ? 1 : 0} Var. / ${iceCount} Gelos)
                        </div>
                    </div>
                </div>
                <button class="btn-craft" ${!(hasWand && iceCount >= 5) ? 'disabled' : ''} 
                    onclick="craftItem('ice_wand', ${p.id})">Fabricar</button>
            </div>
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

// Ajusta o container e o canvas para serem responsivos e performáticos
function resizeCanvas() {
    const scale = window.innerHeight / LOGICAL_HEIGHT;
    const logicalWidth = window.innerWidth / scale;

    canvas.width = logicalWidth;
    canvas.height = LOGICAL_HEIGHT;

    const container = document.getElementById('game-container');
    container.style.width = `${logicalWidth}px`;
    container.style.height = `${LOGICAL_HEIGHT}px`;
    container.style.transform = `scale(${scale})`;

    if (player) {
        player.pos.y = canvas.height - player.hitboxHeight - 40;
    }
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Helper function to interpolate colors (moved here for scope)
function rgbToHex(r, g, b) {
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).padStart(6, '0').toUpperCase();
}

function lerpColor(color1, color2, factor) {
    if (factor <= 0) return color1;
    if (factor >= 1) return color2;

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
        3: '#6E7A96', // Azul Metalizado
        4: '#FF5252', // Carne (Vermelho)
        5: '#F5F5F5', // Osso (Branco)
        6: '#D32F2F',  // Carne Sombra (Vermelho Escuro)
        7: '#008cff',  // Madeira Sombra (Roxo Muito Escuro)
        8: '#002d68',   // Metal Sombra (Cinza Azulado)
        9: '#FFD700',   // Ouro (Amarelo)
        9: '#FFD700',  // Ouro (Amarelo)
        10: '#4A5D23', // Verde podre escuro
        11: '#7A9148', // Verde podre claro
        12: '#E1F5FE', // Gelo Brilho
        13: '#B3E5FC', // Gelo Base
        14: '#81D4FA'  // Gelo Sombra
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
        ],
        wand: [
            [0,0,0,0,0,0,0,0,0,0,7,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0,7,7,7,0,0,0,0],
            [0,0,0,0,0,0,0,0,0,1,7,8,0,0,0,0],
            [0,0,0,0,0,0,0,0,1,2,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,1,2,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,1,2,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,1,2,0,0,0,0,0,0,0,0,0],
            [0,0,0,0,1,2,0,0,0,0,0,0,0,0,0,0],
            [0,0,0,1,2,0,0,0,0,0,0,0,0,0,0,0],
            [0,0,1,2,0,0,0,0,0,0,0,0,0,0,0,0],
            [0,1,2,0,0,0,0,0,0,0,0,0,0,0,0,0],
            [1,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        ],
        ice_wand: [
            [0,0,0,0,0,0,0,0,0,0,12,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0,12,12,12,0,0,0,0],
            [0,0,0,0,0,0,0,0,0,13,12,14,0,0,0,0],
            [0,0,0,0,0,0,0,0,13,14,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,13,14,0,0,0,0,0,0],
            [0,0,0,0,0,0,13,14,0,0,0,0,0,0,0],
            [0,0,0,0,0,13,14,0,0,0,0,0,0,0,0],
            [0,0,0,0,13,14,0,0,0,0,0,0,0,0,0],
            [0,0,0,13,14,0,0,0,0,0,0,0,0,0,0],
            [0,0,13,14,0,0,0,0,0,0,0,0,0,0,0],
            [0,13,14,0,0,0,0,0,0,0,0,0,0,0,0],
            [13,14,0,0,0,0,0,0,0,0,0,0,0,0,0],
        ],
        broom: [
            [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
            [0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0],
            [0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0],
            [0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0],
            [0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0],
            [0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0],
            [0,0,0,0,9,9,0,0,0,0,0,0,0,0,0,0],
            [0,0,0,9,9,9,0,0,0,0,0,0,0,0,0,0],
            [0,0,0,9,9,0,0,0,0,0,0,0,0,0,0,0]
        ],
        meat: [
            [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,5,5,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,5,5,5,5,0,0,0,0,0,0,0],
            [0,0,0,0,5,5,4,4,5,5,0,0,0,0,0,0],
            [0,0,0,5,5,4,4,4,4,5,5,0,0,0,0,0],
            [0,0,5,5,4,4,4,4,4,4,5,5,0,0,0,0],
            [0,0,5,4,4,4,6,6,4,4,4,5,0,0,0,0],
            [0,0,5,4,4,6,6,6,6,4,4,5,0,0,0,0],
            [0,0,5,4,4,6,6,6,6,4,4,5,0,0,0,0],
            [0,0,5,4,4,4,6,6,4,4,4,5,0,0,0,0],
            [0,0,5,5,4,4,4,4,4,4,5,5,0,0,0,0],
            [0,0,0,5,5,4,4,4,4,5,5,0,0,0,0,0],
            [0,0,0,0,5,5,5,5,5,5,0,0,0,0,0,0],
            [0,0,0,0,0,0,5,5,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
        ],
        rotten_meat: [
            [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,5,5,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,5,5,5,5,0,0,0,0,0,0,0],
            [0,0,0,0,5,5,11,11,5,5,0,0,0,0,0],
            [0,0,0,5,5,11,11,11,11,5,5,0,0,0],
            [0,0,5,5,11,11,11,11,11,11,5,5,0,0,0,0],
            [0,0,5,11,11,11,10,10,11,11,11,5,0,0,0,0],
            [0,0,5,11,11,10,10,10,10,11,11,5,0,0,0,0],
            [0,0,5,11,11,10,10,10,10,11,11,5,0,0,0,0],
            [0,0,5,11,11,11,10,10,11,11,11,5,0,0,0,0],
            [0,0,5,5,11,11,11,11,11,11,5,5,0,0,0,0],
            [0,0,0,5,5,11,11,11,11,5,5,0,0,0,0],
            [0,0,0,0,5,5,5,5,5,5,0,0,0,0,0,0],
            [0,0,0,0,0,0,5,5,0,0,0,0,0,0,0,0]
        ],
        bone: [
            [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
            [0,5,5,0,0,0,0,0,0,0,0,0,0,5,5,0],
            [5,5,5,5,0,0,0,0,0,0,0,0,5,5,5,5],
            [5,5,5,5,5,0,0,0,0,0,0,5,5,5,5,5],
            [0,5,5,5,5,5,0,0,0,0,5,5,5,5,5,0],
            [0,0,0,5,5,5,5,5,5,5,5,5,5,0,0,0],
            [0,0,0,0,0,5,5,5,5,5,5,0,0,0,0,0],
            [0,0,0,0,5,5,5,5,5,5,5,5,0,0,0,0],
            [0,0,0,5,5,5,5,5,5,5,5,5,5,0,0,0],
            [0,5,5,5,5,5,0,0,0,0,5,5,5,5,5,0],
            [5,5,5,5,5,0,0,0,0,0,0,5,5,5,5,5],
            [5,5,5,5,0,0,0,0,0,0,0,0,5,5,5,5],
            [0,5,5,0,0,0,0,0,0,0,0,0,0,5,5,0],
            [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
        ],
        stone: [
            [0,0,0,0,0,0,0,2,2,2,0,0,0,0,0,0],
            [0,0,0,0,0,2,2,3,3,3,2,2,0,0,0,0],
            [0,0,0,2,2,3,3,3,3,3,3,3,2,2,0,0],
            [0,0,2,3,3,3,3,3,3,3,3,3,3,3,2,0],
            [0,2,3,3,3,3,3,3,3,3,3,3,3,3,3,2],
            [0,2,3,3,3,3,3,3,3,3,3,3,3,3,3,2],
            [0,2,3,3,3,3,3,3,3,3,3,3,3,3,3,2],
            [0,0,2,3,3,3,3,3,3,3,3,3,3,3,2,0],
            [0,0,0,2,2,3,3,3,3,3,3,3,2,2,0,0],
            [0,0,0,0,0,2,2,2,2,2,2,2,0,0,0,0]
        ],
        ice: [
            [0,0,0,0,0,0,0,14,14,14,0,0,0,0,0,0],
            [0,0,0,0,0,14,14,12,12,12,14,14,0,0,0,0],
            [0,0,0,14,14,12,12,12,12,12,12,12,14,14,0,0],
            [0,0,14,12,12,12,12,12,13,13,13,12,12,12,14,0],
            [0,14,12,12,12,13,13,13,13,13,13,13,12,12,12,14],
            [0,14,12,13,13,13,13,13,13,13,13,13,13,13,12,14],
            [0,14,13,13,13,13,13,13,13,14,14,13,13,13,13,14],
            [0,0,14,13,13,13,14,14,14,14,14,14,13,13,14,0],
            [0,0,0,14,14,14,14,14,14,14,14,14,14,14,0,0],
            [0,0,0,0,0,14,14,14,14,14,14,14,0,0,0,0]
        ]
    },
    drawItem: function(ctx, type, x, y, scale, customColor = null) {
        let matrixType = type;
        let isStoneTool = false;

        if (type.startsWith('stone_')) {
            matrixType = type.replace('stone_', '');
            isStoneTool = true;
        }

        const matrix = this.items[matrixType];
        if (!matrix) return;

        let palette = customColor ? { 1: customColor, 2: this.getShadowColor(customColor) } : { ...this.colors };
        if (isStoneTool) {
            palette[1] = '#9E9E9E'; // Cor de pedra clara
            palette[2] = '#616161'; // Cor de pedra escura (sombra)
        }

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
    shift: { pressed: false },
    arrowleft: { pressed: false },
    arrowright: { pressed: false },
    arrowup: { pressed: false },
    arrowdown: { pressed: false },
    numpad0: { pressed: false }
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
        const biome = getCurrentBiome();
        
        // No deserto, adicionamos um efeito de calor (tremulação) no chão
        if (biome === 'desert' && this.speedModifier === 1) {
            ctx.save();
            const heat = Math.sin(performance.now() * 0.002) * 2;
            ctx.translate(heat, 0);
        }

        ctx.fillStyle = this.color;
        const groundY = canvas.height - this.height - this.yOffset;
        // Desenha duas vezes para o loop infinito
        ctx.fillRect(this.x, groundY, canvas.width + 2, this.height);
        ctx.fillRect(this.x + canvas.width, groundY, canvas.width + 2, this.height);

        // Adiciona detalhes animados apenas na camada principal do chão
        if (this.speedModifier === 1) {
            this.drawDetails(groundY);
        }

        if (biome === 'desert' && this.speedModifier === 1) {
            ctx.restore();
        }
    }

    drawDetails(y) {
        const spacing = 40;
        // Encontra o primeiro ponto da grade no mundo que está visível na tela
        const startWorldX = Math.floor(scrollOffset / spacing) * spacing;
        
        const biome = getCurrentBiome();

        if (biome === 'desert') {
            this.drawDesertDetails(y, startWorldX, spacing);
            return;
        }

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

    drawDesertDetails(y, startWorldX, spacing) {
        for (let worldX = startWorldX; worldX < scrollOffset + canvas.width + spacing; worldX += spacing) {
            const screenX = worldX - scrollOffset;
            const noise = Math.sin(worldX * 0.01) + Math.cos(worldX * 0.005);
            
            // Rachaduras no solo seco do deserto em vez de grama
            if (noise > 0.6) {
                ctx.strokeStyle = 'rgba(0,0,0,0.08)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(screenX, y);
                ctx.lineTo(screenX + (Math.sin(worldX)*8), y + 8);
                ctx.stroke();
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

// --- CLASSES DE CLIMA ---
class RainDrop {
    constructor() {
        this.reset();
    }
    reset() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * -canvas.height;
        this.speed = 10 + Math.random() * 10;
        this.len = 10 + Math.random() * 15;
    }
    update() {
        this.y += this.speed;
        this.x += 1; // Leve inclinação
        if (this.y > canvas.height) this.reset();
    }
    draw() {
        ctx.strokeStyle = `rgba(100, 180, 255, ${weatherIntensity * 0.7})`;
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x + 0.5, this.y + this.len);
        ctx.stroke();
    }
}

// --- CLASSE DE NEVE ---
class SnowParticle {
    constructor() {
        this.reset();
    }
    reset() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * -canvas.height;
        this.speed = 1 + Math.random() * 2; // Neve cai devagar
        this.size = 2 + Math.random() * 3;
        this.swing = Math.random() * Math.PI * 2;
    }
    update() {
        this.y += this.speed;
        this.x += Math.sin(this.swing + this.y * 0.05) * 0.5; // Balanço suave
        if (this.y > canvas.height) this.reset();
    }
    draw() {
        ctx.fillStyle = `rgba(255, 255, 255, ${weatherIntensity * 0.9})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

class SandParticle {
    constructor() {
        this.reset();
    }
    reset() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        if (Math.random() > 0.5) this.x = canvas.width + 10;
        else this.y = -10;
        
        this.vx = -(5 + Math.random() * 10);
        this.vy = 2 + Math.random() * 5;
        this.size = 1 + Math.random() * 3;
        this.opacity = 0.2 + Math.random() * 0.5;
    }
    update() {
        this.x += this.vx;
        this.y += this.vy;
        if (this.x < -10 || this.y > canvas.height + 10) this.reset();
    }
    draw() {
        ctx.fillStyle = `rgba(194, 126, 60, ${this.opacity * weatherIntensity})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

// 2. CLASSE DO JOGADOR
class Player {
    constructor(id = 1) {
        this.id = id;
        // Tenta encontrar o elemento ou cria um novo caso não exista no HTML
        let el = document.getElementById(`player-visual-${id}`);
        if (!el) {
            el = document.createElement('div');
            el.id = `player-visual-${id}`;
            document.getElementById('game-container').appendChild(el);
        }
        // Força a criação da estrutura necessária com Canvas para evitar o erro de getContext
        el.innerHTML = `
            <div class="upper-part">
                <div class="head"><div class="hair"></div></div>
                <div class="torso"></div>
                <div class="broom"></div>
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

        this.pos = { x: this.id === 1 ? 100 : 200, y: 100 };
        this.vel = { x: 0, y: 0 };
        this.scrollOffset = 0;
        this.inventory = Array(16).fill(null);
        this.isInventoryOpen = false;
        this.poisonTimer = 0;
        
        // Inicializa dimensões padrão para evitar que o personagem desapareça no menu
        this.hitboxHeight = 72;
        this.state = 'idle'; // idle, walk, jump, crouch
        this.facing = 'right';
        this.onGround = false;
        this.equippedItem = null;
        
        this.isFlying = false;
        this.lastWPress = 0;
        this.health = 100;
        this.maxHealth = 100;
        this.isPunching = false;
        this.attackCooldown = 0;
        this.isDead = false;
        this.hitTimer = 0;
        this.target = null;
        
        this.isFrozen = false;
        this.iceHP = 0;
        this.frozenTimer = 0;

        // Aplica a customização inicial imediatamente
        this.applyCustomization(this.id === 1 ? playerCustomization : player2Customization);

        // Configuração de Animação (Para quando você carregar o PNG)
        this.frame = 0;
        this.maxFrames = 6;
        this.frameTimer = 0;
    }

    reset() {
        this.pos = { x: this.id === 1 ? 100 : 200, y: 100 };
        this.vel = { x: 0, y: 0 };
        this.state = 'idle';
        this.facing = 'right';
        this.onGround = false;
        this.isFlying = false;
        this.flyY = 0;
        this.equippedItem = null; // Clear equipped item
        this.attackCooldown = 0;
        this.health = 100;
        this.isPunching = false;
        this.isDead = false;
        this.hitTimer = 0;
        
        // Reset visual classes
        this.element.className = `character idle`;
        this.element.style.left = `${this.pos.x}px`;
        this.element.style.top = `${this.pos.y}px`;

        this.applyCustomization(this.id === 1 ? playerCustomization : player2Customization); 
        if (this.handCtx) this.handCtx.clearRect(0, 0, 48, 48);
    }
    draw() {
    }

    attack() {
        if (this.isPunching || this.isDead || this.attackCooldown > 0) return;

        if (this.equippedItem === 'wand' || this.equippedItem === 'ice_wand') {
            this.isPunching = true;
            this.attackCooldown = this.equippedItem === 'ice_wand' ? 45 : 30;
            
            // Procura alvo automático à frente
            let targetX = this.pos.x + scrollOffset + (this.facing === 'right' ? 500 : -500);
            let targetY = this.pos.y + 40;
            let minDist = 500;
            const pCX = this.pos.x + 18 + scrollOffset;

            // Procura entre NPCs (Zumbis, Bruxas ou Aldeões hostis)
            npcs.forEach(n => {
                if (!n.isDead && (n.isZombie || n.isWitch || n.behavior === 'aggressive' || n.behavior === 'scared')) {
                    const d = Math.abs((n.worldX + 18) - pCX);
                    if (d < minDist) { minDist = d; targetX = n.worldX + 18; targetY = n.worldY + 40; }
                }
            });

            // Procura entre Animais
            animals.forEach(a => {
                if (!a.isDead) {
                    const d = Math.abs(a.worldX - pCX);
                    if (d < minDist) { minDist = d; targetX = a.worldX; targetY = canvas.height - 60; }
                }
            });

            // Procura entre Golems (Apenas ativos)
            golems.forEach(g => {
                if (!g.isDead && g.isActive) {
                    const d = Math.abs((g.worldX + g.width/2) - pCX);
                    if (d < minDist) {
                        minDist = d;
                        targetX = g.worldX + g.width/2;
                        targetY = canvas.height - 40 - g.height/2;
                    }
                }
            });

            // Procura outro Player (Multiplayer)
            if (isMultiplayer) {
                const other = this.id === 1 ? player2 : player;
                if (other && !other.isDead) {
                    const oCX = other.pos.x + 18 + scrollOffset;
                    const d = Math.abs(oCX - pCX);
                    if (d < minDist) { minDist = d; targetX = oCX; targetY = other.pos.y + 40; }
                }
            }

            const startX = this.pos.x + scrollOffset + (this.facing === 'right' ? 30 : -10);
            const startY = this.pos.y + 30;
            const isIce = this.equippedItem === 'ice_wand';
            projectiles.push(new MagicProjectile(startX, startY, targetX, targetY, this, isIce));
            
            setTimeout(() => this.isPunching = false, 200);
            return;
        }
        
        this.isPunching = true;
        setTimeout(() => this.isPunching = false, 200);

        // Cálculo de centro para hit preciso (largura é 36px, então centro é +18)
        const playerCenterX = this.pos.x + 18 + scrollOffset;
        
        const damageMap = {
            'sword': 35,
            'axe': 45,
            'stone_sword': 60,
            'stone_axe': 75,
            'wand': 15
        };
        const damage = damageMap[this.equippedItem] || 15;

        // Atacar Animais
        animals.forEach(animal => {
            const dist = Math.abs(playerCenterX - animal.worldX);
            const distY = Math.abs((this.pos.y + 40) - (canvas.height - 60)); 
            if (dist < 60 && distY < 80) {
                animal.takeDamage(damage, playerCenterX);
            }
        });
        
        if (isMultiplayer) {
            const other = this.id === 1 ? player2 : player;
            if (other && Math.abs((this.pos.x + scrollOffset) - (other.pos.x + scrollOffset)) < 60) {
                other.takeDamage(damage, playerCenterX, this);
            }
        }

        npcs.forEach(npc => {
            const npcCenterX = npc.worldX + 18;
            if (Math.abs(playerCenterX - npcCenterX) < 80 && Math.abs(this.pos.y - npc.worldY) < 80 && !npc.isInside) {
                npc.takeDamage(damage, playerCenterX, this);
            }
        });

        // Atacar Golems de Pedra
        golems.forEach(g => {
            const golemCenterX = g.worldX + g.width / 2;
            const dist = Math.abs(playerCenterX - golemCenterX);
            if (dist < 80) g.takeDamage(damage, playerCenterX);
        });

        // Detectar hits em Árvores (apenas na mais próxima)
        let closestTree = null;
        let minDist = 80; // Alcance máximo de 80px

        sceneryItems.forEach(item => { 
            if (item.type === 'tree' && !item.isCut && !item.isFalling) {
                const dist = Math.abs(playerCenterX - (item.worldX + 10)); // +10 para focar no centro do tronco
                if (dist < minDist) {
                    minDist = dist;
                    closestTree = item;
                }
            }
        });

        if (closestTree) {
            const powerMap = {
                'axe': 10,
                'stone_axe': 20,
                'sword': 7,
                'stone_sword': 12
            };
            const power = powerMap[this.equippedItem] || 5;
            closestTree.takeHit(power);
        }
    }

    takeDamage(amount, sourceX, attacker) {
        if (this.isDead) return;
        this.health = Math.max(0, this.health - amount);
        updateHealthUI(this);

        // Feedback visual do player
        this.hitTimer = 10; 
        
        // Knockback do player
        if (this.onGround) this.vel.x = (this.facing === 'right' ? -10 : 10);

        if (this.health <= 0) {
            this.isDead = true;
            document.getElementById(`death-screen-${this.id}`).style.display = 'flex';
        }
    }

    respawn() {
        this.health = 100;
        this.isDead = false;
        this.pos.x = 100;
        this.vel = { x: 0, y: 0 };
        this.scrollOffset = 0;
        npcs.forEach(npc => npc.resetBehavior()); // NPCs esquecem o medo/raiva
        updateHealthUI(this);
        document.getElementById(`death-screen-${this.id}`).style.display = 'none';
    }

    update() {
        if (this.isFrozen) {
            this.frozenTimer--;
            if (this.frozenTimer <= 0) this.isFrozen = false;
        }

        const config = this.id === 1 ? playerCustomization : player2Customization;
        const genderClass = config.gender || 'male';
        const patternClass = genderClass === 'female' ? (config.dressPattern || 'solid') : '';
        
        const input = this.id === 1 ? 
            { left: keys.a, right: keys.d, up: keys.w, down: keys.s, jump: keys.w } : 
            { left: keys.arrowleft, right: keys.arrowright, up: keys.arrowup, down: keys.arrowdown, jump: keys.arrowup };

        if (this.isDead) {
            // Garante que o player morto aplique a classe 'dead' e mantenha a posição no scroll
            this.element.className = `character dead ${genderClass} ${patternClass} ${this.facing === 'left' ? 'facing-left' : ''} ${this.hitTimer > 0 ? 'hit-flash' : ''}`;
            this.element.style.left = `${this.pos.x}px`;
            this.element.style.top = `${this.pos.y}px`;
            return;
        }

        const groundLevel = canvas.height - 40;

        // Lógica de Voo
        if (this.isFlying) {
            this.flyY = Math.sin(performance.now() * 0.005) * 15; // Oscilação similar à bruxa
            this.vel.y = 0;
            if (input.up.pressed) this.vel.y = -6;
            if (input.down.pressed) this.vel.y = 6;
            this.onGround = false;
        } else {
            this.flyY = 0;
            // 1. Aplicar Gravidade
            this.vel.y += gravity;
        }

        // Pulo Responsivo
        if (input.jump.pressed && this.onGround && !this.isFlying) {
            this.vel.y = -12;
            this.onGround = false;
        }

        // 2. Detecção de Colisão AABB com o Solo (Look-ahead)
        // Verificamos: "Se eu me mover agora, eu passarei do solo?"
        if (this.pos.y + this.hitboxHeight + this.vel.y >= groundLevel) {
            this.vel.y = 0; // Para a queda
            this.pos.y = groundLevel - this.hitboxHeight; // Ajusta exatamente no topo
            this.onGround = true;
            this.isFlying = false; // Desequipa vassoura ao tocar o chão
        } else {
            this.onGround = false;
        }

        // Movimentação Lateral e Scroll
        const speed = keys.shift.pressed ? 9 : 5;
        this.vel.x = 0;
        if (input.right.pressed) this.vel.x = speed;
        if (input.left.pressed) this.vel.x = -speed;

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

        // Limites da tela para não sumirem
        if (this.pos.x < 0) this.pos.x = 0;
        if (this.pos.x > canvas.width - 36) this.pos.x = canvas.width - 36;

        // Gerencia tempo do flash de dano
        if (this.hitTimer > 0) this.hitTimer--;

        if (this.attackCooldown > 0) this.attackCooldown--;

        // Gerencia efeito de envenenamento individual
        if (this.poisonTimer > 0) {
            this.poisonTimer--;
            if (this.poisonTimer === 0) {
                // Ao acabar, fica com 1 a 3 corações (10 a 30 HP)
                this.health = 10 + Math.floor(Math.random() * 21);
                updateHealthUI(this);
            }
        }

        // Máquina de Estados Simples
        if (this.isPunching) this.state = 'punching';
        else if (!this.onGround) this.state = 'jump';
        else if (input.down.pressed && !this.isFlying) this.state = 'crouch';
        else if (input.right.pressed || input.left.pressed) this.state = 'walk';
        else this.state = 'idle';

        if (this.isFrozen) this.state = 'idle'; // Força estado parado

        // Atualiza renderização da mão
        this.handCtx.clearRect(0, 0, 48, 48);
        if (this.equippedItem) {
            // Escala 3 para combinar com os "pixels" do corpo do personagem
            ItemDrawer.drawItem(this.handCtx, this.equippedItem, 0, 0, 3);
        }

        // Atualiza o estilo de cabelo via CSS
        const hairEl = this.element.querySelector('.hair');
        if (hairEl) hairEl.className = 'hair ' + (config.hairType || 'hair-short');

        // Sincroniza o DOM com a lógica do jogo
        this.element.className = `character ${genderClass} ${patternClass} ${this.state} ${this.facing === 'left' ? 'facing-left' : ''} 
            ${this.isPunching ? 'punching' : ''} ${this.hitTimer > 0 ? 'hit-flash' : ''}
            ${this.equippedItem ? 'holding-item' : ''} ${this.isFlying ? 'flying' : ''}
            ${this.poisonTimer > 0 ? 'poisoned' : ''} ${this.isFrozen ? 'frozen' : ''}`;
        
        // Usamos left/top para posicionamento para liberar o transform para o CSS
        this.element.style.left = `${this.pos.x}px`;
        this.element.style.top = `${this.pos.y + this.flyY + vScrollOffset}px`;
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
        
        // Aplica métricas de corpo
        let bodyMetrics = { w: 8, x: 2 }; 
        if (c.bodyType === 'thin') bodyMetrics = { w: 6, x: 3 };
        if (c.bodyType === 'large') bodyMetrics = { w: 10, x: 1 };

        this.element.style.setProperty('--w-torso', bodyMetrics.w);
        this.element.style.setProperty('--x-torso', bodyMetrics.x);
        this.element.style.setProperty('--x-arm-r', bodyMetrics.w);
        this.element.style.setProperty('--x-hand', bodyMetrics.w + 1);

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

// --- CLASSE DE PROJÉTIL MÁGICO ---
class MagicProjectile {
    constructor(worldX, y, targetX, targetY, owner, isIce = false) {
        this.worldX = worldX; // Posição inicial X no mundo
        this.y = y; // Posição inicial Y no mundo
        this.owner = owner;
        this.isIce = isIce;
        this.speed = 7;
        this.history = []; // Armazena posições anteriores para o rastro
        const angle = Math.atan2(targetY - y, targetX - worldX); // Cálculo correto usando coordenadas do mundo
        this.vx = Math.cos(angle) * this.speed;
        this.vy = Math.sin(angle) * this.speed;
        this.life = 100;
        this.color = isIce ? '#E1F5FE' : '#00E5FF';
    }
    update() {
        // Adiciona posição atual ao histórico do rastro
        this.history.push({x: this.worldX, y: this.y});
        if (this.history.length > 8) this.history.shift();

        this.worldX += this.vx;
        this.y += this.vy;
        this.life--;

        // Colisão com NPCs (Apenas se o projétil vier de um Jogador)
        const isPlayerOwner = this.owner === player || (isMultiplayer && this.owner === player2);
        if (isPlayerOwner) {
            // NPCs (Monstros ou Aldeões com intenção de ataque/fuga)
            npcs.forEach(n => {
                if (!n.isDead && !n.isInside && 
                    Math.abs(this.worldX - (n.worldX + 18)) < 25 && Math.abs(this.y - (n.worldY + 40)) < 40) {
                    n.takeDamage(this.isIce ? 0 : 20, this.worldX, this.owner, this.isIce);
                    this.life = 0;
                }
            });

            // Animais (Sempre vulneráveis a magia)
            animals.forEach(a => {
                if (!a.isDead && Math.abs(this.worldX - a.worldX) < 30 && Math.abs(this.y - (canvas.height - 60)) < 40) {
                    a.takeDamage(this.isIce ? 0 : 20, this.worldX, this.isIce);
                    this.life = 0;
                }
            });

            // Golems (Apenas se estiverem despertos/atacando)
            golems.forEach(g => {
                if (!g.isDead && g.isActive && Math.abs(this.worldX - (g.worldX + g.width/2)) < g.width/2 + 10 && 
                    Math.abs(this.y - (canvas.height - 40 - g.height/2)) < g.height/2 + 10) {
                    g.takeDamage(this.isIce ? 5 : 20, this.worldX); // Golems tomam pouco dano de gelo, mas não congelam (são de pedra)
                    this.life = 0;
                }
            });
        }

        // Colisão com o Player 1 e 2
        [player, player2].forEach(p => {
            if (p && this.owner !== p) {
                const pCX = p.pos.x + 18 + scrollOffset;
                const pCY = p.pos.y + 40;
                if (Math.abs(this.worldX - pCX) < 25 && Math.abs(this.y - pCY) < 40) {
                    p.takeDamage(20, this.worldX);
                    this.life = 0;
                }
            }
        });
    }
    draw() {
        const screenX = this.worldX - scrollOffset;
        
        // Desenha o rastro (trail)
        this.history.forEach((pos, i) => {
            const sX = pos.x - scrollOffset;
            const opacity = (i / this.history.length) * 0.5;
            ctx.fillStyle = this.isIce ? `rgba(255, 255, 255, ${opacity})` : `rgba(0, 229, 255, ${opacity})`;
            ctx.beginPath();
            ctx.arc(sX, pos.y, 4 * (i / this.history.length), 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.fillStyle = this.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(screenX, this.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    }
}

// --- CLASSE DE PARTÍCULA DE FUMAÇA ---
class SmokeParticle {
    constructor(worldX, y, type = 'puff') {
        this.worldX = worldX;
        this.y = y;
        this.type = type;
        
        if (type === 'chimney') {
            this.size = 4 + Math.random() * 6; // Partículas maiores para a chaminé
            this.opacity = 0.6 + Math.random() * 0.2;
            this.vx = (Math.random() - 0.5) * 0.5;
            this.vy = -0.4 - Math.random() * 0.8; // Sobe mais devagar e constante
            this.decay = 0.002; // Vida mais longa (demora mais para sumir)
        } else {
            this.size = 1.5 + Math.random() * 3; // Partículas pequenas para explosão/puff
            this.opacity = 0.4 + Math.random() * 0.3;
            this.vx = (Math.random() - 0.5) * 0.8;
            this.vy = -0.5 - Math.random() * 1;
            this.decay = 0.005; // Some mais rápido
        }
    }
    update() {
        this.worldX += this.vx;
        this.y += this.vy;
        // Diminuição de tamanho proporcional ao tipo (fumaça da chaminé encolhe mais devagar)
        this.size *= (this.type === 'chimney' ? 0.996 : 0.98);
        this.opacity -= this.decay;
    }
    draw() {
        ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity})`;
        ctx.beginPath();
        ctx.arc(this.worldX - scrollOffset, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

// --- CLASSE DE ESTILHAÇO DE GELO ---
class IceShard {
    constructor(worldX, y, size = 2) {
        this.worldX = worldX;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 6;
        this.vy = -Math.random() * 5;
        this.size = size;
        this.life = 1.0;
    }
    update() {
        this.worldX += this.vx;
        this.y += this.vy;
        this.vy += 0.2; // Gravidade
        this.life -= 0.03;
    }
    draw() {
        if (this.life <= 0) return;
        ctx.save(); // Isola completamente o estilo deste pixel
        ctx.shadowBlur = 0;
        ctx.shadowColor = 'transparent';
        ctx.globalAlpha = this.life;
        ctx.fillStyle = `rgba(200, 240, 255, ${this.life})`;
        ctx.fillRect(Math.floor(this.worldX - scrollOffset), Math.floor(this.y), this.size, this.size);
        ctx.restore();
    }
}

// Função auxiliar para criar explosão de pixels brancos na morte
function spawnPixelExplosion(worldX, y, count = 12) {
    for (let i = 0; i < count; i++) {
        const p = new SmokeParticle(worldX, y, 'puff');
        p.vx = (Math.random() - 0.5) * 3; // Dispersão mais suave
        p.vy = (Math.random() - 0.5) * 3; 
        smokeParticles.push(p);
    }
}

function spawnIceShatter(worldX, y, count = 15, size = 2) {
    for (let i = 0; i < count; i++) {
        iceParticles.push(new IceShard(worldX, y, size));
    }
}

// --- CLASSE DE PARTÍCULA DE FOLHA ---
class LeafParticle {
    constructor(worldX, y, color) {
        this.worldX = worldX;
        this.y = y;
        this.color = color;
        this.vx = (Math.random() - 0.5) * 2;
        this.vy = Math.random() * 1.5;
        this.life = 1.0;
    }
    update() {
        this.worldX += this.vx;
        this.y += this.vy;
        this.vy += 0.03; // Gravidade leve
        this.life -= 0.01;
    }
    draw() {
        ctx.fillStyle = this.color;
        ctx.globalAlpha = this.life;
        ctx.fillRect(this.worldX - scrollOffset, this.y, 1, 1);
        ctx.globalAlpha = 1.0;
    }
}

// --- CLASSE DE ITEM CAÍDO (PICKUP) ---
class DroppedItem {
    constructor(worldX, y, type) {
        this.worldX = worldX;
        this.y = y;
        this.type = type;
        this.vx = (Math.random() - 0.5) * 4;
        this.vy = -3 - Math.random() * 3;
        this.groundY = canvas.height - 40 - 16;
        this.collected = false;
    }
    update() {
        if (this.y < this.groundY) {
            this.vy += 0.4;
            this.y += this.vy;
            this.worldX += this.vx;
        } else {
            this.y = this.groundY;
            this.vx *= 0.9;
        }
        [player, player2].forEach(p => {
            if (p) {
                const pCX = p.pos.x + 18 + scrollOffset;
                if (Math.abs(pCX - this.worldX) < 30 && Math.abs((p.pos.y + 36) - this.y) < 40) {
                    addToInventory(p, this.type, 1);
                    this.collected = true;
                }
            }
        });
    }
    draw() {
        const screenX = this.worldX - scrollOffset;
        ItemDrawer.drawItem(ctx, this.type, screenX, this.y, 1);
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
        this.doorColor = options.doorColor || '#3E2723';
        this.textureType = options.textureType || 'plain'; // 'plain', 'wood', 'brick'
        this.brickColor = options.brickColor || 'rgba(0,0,0,0.1)';
        this.floors = options.floors || (options.style === 'desert' ? 0.8 : 1);
        this.isSnowy = options.isSnowy || false;
        
        // Define cores baseadas no tipo para evitar verde no deserto
        let defaultFoliage = '#2E7D32';
        if (options.treeType === 'cactus') defaultFoliage = '#689F38'; // Verde seco/oliva
        if (options.treeType === 'dry_bush' || options.style === 'ice') defaultFoliage = '#1B3022'; // Pinheiros escuros
        if (options.treeType === 'cherry') defaultFoliage = '#FFB7C5';

        this.width = options.width || 100;
        this.roofType = options.roofType || 'triangle';
        this.treeType = options.treeType || 'round'; // 'round', 'pine', 'cherry', 'bush'
        this.foliageColor = options.foliageColor || defaultFoliage;
        this.trunkHeight = options.trunkHeight || 80;
        if (this.treeType === 'cactus' || this.treeType === 'dry_bush') this.trunkHeight = 0;
        this.isCut = false;
        this.isFalling = false;
        this.fallAngle = 0;
        this.style = options.style || 'default';
        this.fallDirection = 1;
        this.hp = 70; 
        this.hasChimney = options.hasChimney || false;
        this.shakeTimer = 0;

        if (this.type === 'pyramid') {
            this.peakColor = options.peakColor || ['#FFD700', '#81D4FA', '#CE93D8', '#9E9E9E', '#F48FB1'][Math.floor(Math.random() * 5)];
            this.peakPattern = options.peakPattern || ['solid', 'stripes', 'dots', 'bricks', 'waves'][Math.floor(Math.random() * 5)];
            this.options.peakColor = this.peakColor;
            this.options.peakPattern = this.peakPattern;
        }
    }

    takeHit(power = 1) {
        if (this.isCut || this.isFalling) return;
        this.hp -= power;
        this.shakeTimer = 10;
        
        const groundY = canvas.height - 40;
        const pColor = (this.treeType === 'dry_bush') ? '#8D6E63' : (this.treeType === 'cactus' ? '#4E6E35' : this.foliageColor);
        // Spawn de folhas
        for(let i = 0; i < 8; i++) {
            leafParticles.push(new LeafParticle(this.worldX + Math.random() * 20, groundY - this.trunkHeight, pColor));
        }

        if (this.hp <= 0) {
            this.isFalling = true;
            this.fallAngle = 0;
            const playerCenterX = player.pos.x + 18 + scrollOffset;
            this.fallDirection = (this.worldX + 10) > playerCenterX ? 1 : -1;
        }
    }

    drawFoliage(ctx, centerX, topY) {
        ctx.save();
        ctx.fillStyle = this.foliageColor;
        if (this.treeType === 'pine') {
            const layers = 5;
            for(let i = 0; i < layers; i++) {
                ctx.beginPath();
                const layerBottomY = topY + 40 - (i * 20); // Começa mais baixo para cobrir o tronco
                const width = 45 - (i * 7);
                ctx.moveTo(centerX - width, layerBottomY);
                ctx.lineTo(centerX, layerBottomY - 35);
                ctx.lineTo(centerX + width, layerBottomY);
                ctx.fill();
                // Volume simulado com sombra
                if (this.isSnowy) {
                    ctx.fillStyle = '#FFFFFF';
                    ctx.beginPath();
                    ctx.moveTo(centerX - width * 0.5, layerBottomY - 10);
                    ctx.lineTo(centerX, layerBottomY - 25);
                    ctx.lineTo(centerX + width * 0.5, layerBottomY - 10);
                    ctx.fill();
                }
                ctx.fillStyle = 'rgba(0,0,0,0.1)';
                ctx.fill();
                ctx.fillStyle = this.foliageColor;
            }
        } else if (this.treeType === 'cherry') {
            const clusters = [
                {x: 0, y: -20, r: 35}, {x: -25, y: 0, r: 28}, {x: 25, y: 0, r: 28},
                {x: -15, y: -40, r: 25}, {x: 15, y: -40, r: 25}, {x: 0, y: 10, r: 30}
            ];
            clusters.forEach(c => {
                ctx.beginPath();
                ctx.arc(centerX + c.x, topY + c.y, c.r, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = 'rgba(0,0,0,0.05)';
                ctx.beginPath();
                ctx.arc(centerX + c.x + 4, topY + c.y + 4, c.r * 0.8, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = this.foliageColor;
            });
        } else if (this.treeType === 'bush') {
            ctx.beginPath();
            ctx.arc(centerX, topY, 30, 0, Math.PI * 2);
            ctx.arc(centerX - 15, topY + 5, 22, 0, Math.PI * 2);
            ctx.arc(centerX + 15, topY + 5, 22, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.treeType === 'cactus') {
            const size = this.options.cactusSize || 'large';
            let cW = 16, cH = 70;
            if (size === 'small') { cW = 8; cH = 35; }
            if (size === 'medium') { cW = 12; cH = 55; }

            ctx.fillStyle = this.foliageColor;
            ctx.fillRect(centerX - cW/2, topY - cH, cW, cH);
            
            // Braços
            if (size !== 'small') {
                const armY1 = topY - cH * 0.6;
                const armY2 = topY - cH * 0.45;
                ctx.fillRect(centerX - cW*1.5, armY1, cW*1.5, cW/2);
                ctx.fillRect(centerX - cW*1.5, armY1 - cH*0.2, cW/2, cH*0.2);
                ctx.fillRect(centerX + cW/2, armY2, cW*1.5, cW/2);
                ctx.fillRect(centerX + cW*1.5 - cW/2, armY2 - cH*0.2, cW/2, cH*0.2);
            }
            // Pontinhos (espinhos)
            ctx.fillStyle = 'rgba(0,0,0,0.2)';
            ctx.fillRect(centerX - 2, topY - 40, 2, 2);
            ctx.fillRect(centerX + 2, topY - 15, 2, 2);
        } else if (this.treeType === 'dry_bush') {
            ctx.strokeStyle = this.foliageColor;
            ctx.lineWidth = 2;
            for(let i=0; i<5; i++) {
                ctx.beginPath();
                ctx.moveTo(centerX, topY);
                const angle = i * 0.8 + 0.4;
                ctx.lineTo(centerX + Math.cos(angle) * 25, topY - Math.abs(Math.sin(angle) * 20));
                ctx.stroke();
            }
        } else {
            const clusters = [
                {x: 0, y: 0, r: 45}, {x: -25, y: -15, r: 32}, {x: 25, y: -15, r: 32},
                {x: 0, y: -35, r: 30}, {x: -15, y: 15, r: 25}, {x: 15, y: 15, r: 25}
            ];
            clusters.forEach(c => {
                ctx.beginPath();
                ctx.arc(centerX + c.x, topY + c.y, c.r, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = 'rgba(0,0,0,0.05)';
                ctx.beginPath();
                ctx.arc(centerX + c.x + 5, topY + c.y + 5, c.r * 0.8, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = this.foliageColor;
            });
            if (this.foliageColor.includes('32') || this.foliageColor.includes('47')) {
                ctx.fillStyle = '#D32F2F';
                ctx.fillRect(centerX - 15, topY - 15, 5, 5);
                ctx.fillRect(centerX + 10, topY + 5, 5, 5);
                ctx.fillRect(centerX - 5, topY + 20, 5, 5);
            }
        }
        ctx.restore();
    }

    draw() {
        let shakeX = 0;
        if (this.shakeTimer > 0) {
            shakeX = Math.sin(performance.now() * 0.1) * 3;
            this.shakeTimer--;
        }
        const screenX = this.worldX - scrollOffset + shakeX;
        const groundY = canvas.height - 40;

        if (this.type === 'pyramid') {
            const h = 350;
            const w = this.width || 500;
            const y = groundY - h;
            
            // Corpo da Pirâmide
            ctx.fillStyle = this.color || '#D2B48C';
            ctx.beginPath();
            ctx.moveTo(screenX, groundY);
            ctx.lineTo(screenX + w / 2, y);
            ctx.lineTo(screenX + w, groundY);
            ctx.fill();
            
            // Sombra lateral da pirâmide
            ctx.fillStyle = 'rgba(0,0,0,0.1)';
            ctx.beginPath();
            ctx.moveTo(screenX + w / 2, y);
            ctx.lineTo(screenX + w, groundY);
            ctx.lineTo(screenX + w * 0.8, groundY);
            ctx.fill();

            // Novo Pico Detalhado com Cor e Padrão Aleatório
            const peakHeight = 85;
            const curY = y;
            const hSeg = peakHeight;
            const getW = (targetY) => w * ((targetY - y) / h);
            const wTop = 0; // O topo exato é um ponto (largura 0)
            const wBot = getW(y + hSeg);

            ctx.save();
            ctx.beginPath();
            ctx.moveTo(screenX + (w - wTop)/2, curY);
            ctx.lineTo(screenX + (w + wTop)/2, curY);
            ctx.lineTo(screenX + (w + wBot)/2, curY + hSeg);
            ctx.lineTo(screenX + (w - wBot)/2, curY + hSeg);
            ctx.closePath();
            ctx.clip();

            // Cor base
            ctx.fillStyle = this.peakColor;
            ctx.fill();

            // Padrões
            ctx.fillStyle = 'rgba(0,0,0,0.15)';
            if (this.peakPattern === 'stripes') {
                for(let x = 0; x < w; x+=10) ctx.fillRect(screenX + x, curY, 4, hSeg);
            } else if (this.peakPattern === 'dots') {
                for(let x = 0; x < w; x+=12) {
                    for(let py = 0; py < hSeg; py+=8) ctx.fillRect(screenX + x + (py%16), curY + py, 4, 4);
                }
            } else if (this.peakPattern === 'bricks') {
                for(let py = 0; py < hSeg; py+=6) {
                    const off = (py%12) ? 10 : 0;
                    for(let x = 0; x < w; x+=20) ctx.fillRect(screenX + x + off, curY + py, 15, 4);
                }
            } else if (this.peakPattern === 'waves') {
                ctx.strokeStyle = 'rgba(0,0,0,0.2)';
                ctx.lineWidth = 2;
                for(let x = 0; x < w; x+=15) {
                    ctx.beginPath();
                    ctx.moveTo(screenX + x, curY);
                    ctx.lineTo(screenX + x + 10, curY + hSeg);
                    ctx.stroke();
                }
            }
            ctx.restore();

            // Porta
            ctx.fillStyle = this.doorColor;
            const doorW = 45, doorH = 95; // Tamanho padrão das casas
            ctx.fillRect(screenX + w/2 - doorW/2, groundY - doorH, doorW, doorH);
            
            // Janelas quadradas padrão
            ctx.fillStyle = (ambientBrightness < 0.7) ? '#FFEB3B' : '#333';
            ctx.fillRect(screenX + w*0.3, groundY - 120, 35, 35);
            ctx.fillRect(screenX + w*0.7 - 35, groundY - 120, 35, 35);

        } else if (this.type === 'house' && this.style === 'ice') {
            const radius = this.width / 2;
            const y = groundY;
            const isNight = ambientBrightness < 0.7;
            const doorCenterX = this.worldX + this.width / 2;
            const hasNpcsInside = npcs.some(n => Math.abs(n.homeX - doorCenterX) < 5 && n.isInside && !n.isDead);
            
            // Corpo do Iglu (Meia-lua)
            ctx.fillStyle = this.color || '#F0F4F8';
            ctx.beginPath();
            ctx.arc(screenX + radius, y, radius, Math.PI, 0);
            ctx.fill();

            // Textura de Tijolos de Gelo (Estilo Casas)
            ctx.save();
            ctx.beginPath();
            ctx.arc(screenX + radius, y, radius, Math.PI, 0);
            ctx.clip();
            ctx.fillStyle = 'rgba(0,0,0,0.05)';
            const bw = 20, bh = 10;
            for(let row = 0; row < radius/bh; row++) {
                const offset = (row % 2) * (bw/2);
                for(let col = -1; col < this.width/bw; col++) {
                    ctx.fillRect(screenX + col*bw + offset + 2, y - (row+1)*bh + 2, bw - 4, bh - 4);
                }
            }
            ctx.restore();

            // Chaminé
            ctx.fillStyle = '#D1D9E0';
            ctx.fillRect(screenX + radius + 15, y - radius - 10, 12, 25);
            if (Math.random() < 0.05) smokeParticles.push(new SmokeParticle(this.worldX + radius + 21, y - radius - 15, 'chimney'));

            // Porta de Iglu Arredondada e Menor (35x75)
            ctx.fillStyle = this.doorColor || '#2C3E50';
            const doorW = 35, doorH = 75;
            const dx = screenX + radius - doorW/2;
            const dy = y - doorH;
            const r = 12; // Raio do arredondamento
            
            ctx.beginPath();
            ctx.moveTo(dx, y); // Canto inferior esquerdo
            ctx.lineTo(dx, dy + r);
            ctx.quadraticCurveTo(dx, dy, dx + r, dy); // Canto superior esquerdo
            ctx.lineTo(dx + doorW - r, dy);
            ctx.quadraticCurveTo(dx + doorW, dy, dx + doorW, dy + r); // Canto superior direito
            ctx.lineTo(dx + doorW, y); // Canto inferior direito
            ctx.closePath();
            ctx.fill();

            // Janelas Padrão (35x35)
            ctx.fillStyle = (isNight && hasNpcsInside) ? '#FFEB3B' : '#333';
            ctx.fillRect(screenX + radius - 65, y - 60, 35, 35);
            ctx.fillRect(screenX + radius + 30, y - 60, 35, 35);
        }
        else if (this.type === 'tree') {
            const hasTrunk = this.treeType !== 'cactus' && this.treeType !== 'dry_bush';

            // Toco da árvore (desenhado se estiver cortada ou caindo)
            if (this.isCut || this.isFalling) {
                if (hasTrunk) {
                    ctx.fillStyle = '#3E2723';
                    ctx.fillRect(screenX + 5, groundY - 15, 10, 15);
                }
                if (this.isCut) return;
            }

            if (this.isFalling) {
                this.fallAngle += 0.08; // Velocidade da queda
                if (this.fallAngle >= Math.PI / 2) {
                    this.isFalling = false;
                    this.isCut = true;
                    // Drops quando a árvore termina de cair e atinge o chão
                    let woodGained = 4 + Math.floor(Math.random() * 5);
                    if (this.treeType === 'cactus') woodGained = 2;
                    if (this.treeType === 'dry_bush') woodGained = 1;

                    for(let i = 0; i < woodGained; i++) {
                        droppedItems.push(new DroppedItem(this.worldX + 5, groundY - 20, 'wood'));
                    }
                    return;
                }

                ctx.save();
                const pivotY = hasTrunk ? groundY - 15 : groundY;
                ctx.translate(screenX + 10, pivotY);
                ctx.rotate(this.fallAngle * this.fallDirection);
                
                if (hasTrunk) {
                    const trunkH = this.trunkHeight - 15;
                    ctx.fillStyle = '#3E2723';
                    ctx.fillRect(-5, -trunkH, 10, trunkH);
                }
                this.drawFoliage(ctx, 0, hasTrunk ? -(this.trunkHeight - 15) : 0);
                ctx.restore();
            } else {
                // Desenho normal da árvore em pé
                if (hasTrunk) {
                    ctx.fillStyle = '#3E2723';
                    ctx.fillRect(screenX + 5, groundY - this.trunkHeight, 10, this.trunkHeight);
                }
                this.drawFoliage(ctx, screenX + 10, groundY - this.trunkHeight);
            }
        } else if (this.type === 'house') {
            const floorH = 160; // Altura proporcional para as casas procedurais
            const totalH = floorH * this.floors;
            const y = groundY - totalH;
            const isNight = ambientBrightness < 0.7;
            const doorCenterX = this.worldX + this.width / 2;
            
            // Lógica das luzes: acendem se for noite E houver algum NPC desta casa lá dentro
            const hasNpcsInside = npcs.some(n => Math.abs(n.homeX - doorCenterX) < 5 && n.isInside && !n.isDead);

            // Corpo da Casa com Texturas
            ctx.fillStyle = this.color;
            ctx.fillRect(screenX, y, this.width, totalH);
            
            // Garante que a textura não vaze para fora do corpo da casa
            ctx.save();
            ctx.beginPath();
            ctx.rect(screenX, y, this.width, totalH);
            ctx.clip();

            if (this.textureType === 'brick') {
                ctx.fillStyle = this.brickColor;
                const bw = 20, bh = 10;
                for(let row = 0; row < totalH/bh; row++) {
                    const offset = (row % 2) * (bw/2);
                    for(let col = -1; col < this.width/bw; col++) {
                        ctx.fillRect(screenX + col*bw + offset + 2, y + row*bh + 2, bw - 4, bh - 4);
                    }
                }
            } else if (this.textureType === 'wood') {
                ctx.strokeStyle = 'rgba(0,0,0,0.15)';
                ctx.lineWidth = 3;
                for(let col = 15; col < this.width; col += 20) {
                    ctx.beginPath();
                    ctx.moveTo(screenX + col, y);
                    ctx.lineTo(screenX + col, groundY);
                    ctx.stroke();
                }
            }
            ctx.restore();

            // Detalhes de Bioma Deserto
            if (this.style === 'desert') {
                ctx.fillStyle = 'rgba(0,0,0,0.1)';
                // Adiciona detalhes triangulares na fachada (estilo Adobe)
                for(let i=0; i<3; i++) {
                    ctx.beginPath();
                    ctx.moveTo(screenX + 20 + i*30, y + 20);
                    ctx.lineTo(screenX + 30 + i*30, y + 10);
                    ctx.lineTo(screenX + 40 + i*30, y + 20);
                    ctx.fill();
                }
            }

            // Chaminé (Desenhar antes do telhado para ficar atrás)
            if (this.hasChimney) {
                ctx.fillStyle = this.color;
                ctx.fillRect(screenX + 20, y - 40, 15, 45);
                // Spawn de fumaça (apenas se estiver visível na tela para performance)
                if (Math.random() < 0.1 && screenX > -50 && screenX < canvas.width + 50) {
                    smokeParticles.push(new SmokeParticle(this.worldX + 27, y - 45, 'chimney'));
                }
            }

            // Telhado
            ctx.fillStyle = this.roofColor;
            ctx.beginPath();
            if (this.style === 'desert') {
                // Telhado piramidal alto
                ctx.moveTo(screenX - 5, y);
                ctx.lineTo(screenX + this.width / 2, y - 110);
                ctx.lineTo(screenX + this.width + 5, y);
            } else {
                ctx.moveTo(screenX - 15, y);
                ctx.lineTo(screenX + this.width / 2, y - 60);
                ctx.lineTo(screenX + this.width + 15, y);
            }
            ctx.fill();

            // Porta (Maior que o avatar: avatar max 84px, porta 95px)
            ctx.fillStyle = this.doorColor;
            const doorW = 45, doorH = 95;
            ctx.fillRect(screenX + this.width/2 - doorW/2, groundY - doorH, doorW, doorH);
            
            // Janelas para cada andar
            ctx.fillStyle = (isNight && hasNpcsInside) ? '#FFEB3B' : '#333';
            for (let i = 0; i < this.floors; i++) {
                const windowY = y + (i * floorH) + 40;
                ctx.fillRect(screenX + 25, windowY, 35, 35);
                ctx.fillRect(screenX + this.width - 60, windowY, 35, 35);
            }
        }
    }
}

// --- CLASSE STONE GOLEM ---
class StoneGolem {
    constructor(worldX) {
        this.worldX = worldX;
        this.width = 40 + Math.random() * 40;
        this.height = 30 + Math.random() * 30;
        this.hp = 100;
        this.isDead = false;
        this.isActive = false;
        this.attackCooldown = 0;
        this.facing = 'right';
        this.color = ['#9E9E9E', '#757575', '#616161', '#424242'][Math.floor(Math.random() * 4)];
        this.speedMultiplier = 0.4 + Math.random() * 0.4;
        
        this.element = document.createElement('div');
        this.element.className = 'rock';
        this.element.innerHTML = `
            <div class="golem-limb golem-leg-l"></div>
            <div class="golem-limb golem-leg-r"></div>
            <div class="rock-body">
                <div class="rock-visual">
                    <div class="rock-texture"></div>
                </div>
                <div class="golem-limb golem-arm-l"></div>
                <div class="golem-limb golem-arm-r"></div>
            </div>
        `;
        
        const body = this.element.querySelector('.rock-body');
        body.style.width = `${this.width}px`;
        body.style.height = `${this.height}px`;
        const visual = this.element.querySelector('.rock-visual');
        visual.style.background = this.color;

        // Gerar forma irregular (Polígono)
        const vertices = 6 + Math.floor(Math.random() * 4);
        const points = [];
        for (let i = 0; i < vertices; i++) {
            const angle = (i / vertices) * Math.PI * 2;
            const r = 40 + Math.random() * 10; // Raio entre 40% e 50%
            points.push(`${50 + Math.cos(angle) * r}% ${50 + Math.sin(angle) * r}%`);
        }
        visual.style.clipPath = `polygon(${points.join(',')})`;
        
        document.getElementById('game-container').appendChild(this.element);
    }

    takeDamage(amount, sourceX) {
        if (this.isDead) return;
        this.hp -= amount;
        this.isActive = true; // Ativa o golem ao receber dano
        
        this.element.classList.add('hit-flash');
        setTimeout(() => this.element.classList.remove('hit-flash'), 100);

        if (this.hp <= 0) {
            this.isDead = true;
            spawnPixelExplosion(this.worldX + this.width/2, canvas.height - 40 - this.height/2);
            this.element.remove();
            
            const stoneCount = 2 + Math.floor(Math.random() * 3);
            for(let i = 0; i < stoneCount; i++) {
                droppedItems.push(new DroppedItem(this.worldX + this.width/2, canvas.height - 60, 'stone'));
            }
        }
    }

    update() {
        if (this.isDead) return;

        if (this.attackCooldown > 0) this.attackCooldown--;

        if (this.isActive) {
            const playerCenterX = player.pos.x + 18 + scrollOffset;
            const dist = Math.abs(playerCenterX - (this.worldX + this.width/2));
            
            this.element.classList.add('golem-active');
            
            if (dist > 800) {
                this.isActive = false;
                this.element.classList.remove('golem-walk');
            } else {
                const dir = Math.sign(playerCenterX - (this.worldX + this.width/2));
                this.facing = dir > 0 ? 'right' : 'left';
                this.worldX += dir * 2 * this.speedMultiplier;
                this.element.classList.add('golem-walk');
                
                if (dist < 45 && this.attackCooldown <= 0) {
                    player.takeDamage(10, this.worldX); // 10 hits para matar (100 HP / 10 = 10)
                    player.vel.x = dir * 10;
                    this.attackCooldown = 60; // 1 segundo de intervalo entre ataques
                }
            }
            
            if (this.facing === 'left') this.element.classList.add('facing-left');
            else this.element.classList.remove('facing-left');
        } else {
            this.element.classList.remove('golem-active');
            this.element.classList.remove('golem-walk');
        }

        const screenX = this.worldX - scrollOffset;
        const groundY = canvas.height - 40 - this.height + vScrollOffset;
        this.element.style.left = `${screenX}px`;
        this.element.style.top = `${groundY}px`;
        this.element.style.display = (screenX < -200 || screenX > canvas.width + 200) ? 'none' : 'block';
    }
}

// --- CLASSE SNOW GOLEM ---
class SnowGolem extends StoneGolem {
    constructor(worldX) {
        super(worldX);
        this.color = '#FFFFFF';
        this.speedMultiplier = 0.6 + Math.random() * 0.4;
        const visual = this.element.querySelector('.rock-visual');
        visual.style.background = '#FFFFFF';
        visual.style.boxShadow = 'inset -8px -8px 0 rgba(0,191,255,0.1)';
        
        // Sobrescreve as pernas e braços para cores de "galho"
        this.element.querySelectorAll('.golem-limb').forEach(limb => {
            limb.style.background = '#5D4037';
        });

        // Forma mais arredondada para bolas de neve
        visual.style.clipPath = 'circle(50% at 50% 50%)';
    }

    takeDamage(amount, sourceX) {
        if (this.isDead) return;
        this.hp -= amount;
        this.isActive = true;
        this.element.classList.add('hit-flash');
        setTimeout(() => this.element.classList.remove('hit-flash'), 100);

        if (this.hp <= 0) {
            this.isDead = true;
            spawnPixelExplosion(this.worldX + this.width/2, canvas.height - 40 - this.height/2);
            this.element.remove();
            const iceCount = 2 + Math.floor(Math.random() * 3);
            for(let i = 0; i < iceCount; i++) {
                droppedItems.push(new DroppedItem(this.worldX + this.width/2, canvas.height - 60, 'ice'));
            }
        }
    }

    update() {
        super.update();
        if (this.isActive && !this.isDead && this.attackCooldown <= 0) {
            const playerCenterX = player.pos.x + 18 + scrollOffset;
            const dist = Math.abs(playerCenterX - (this.worldX + this.width/2));
            if (dist < 400 && dist > 100) { // Ataque à distância opcional ou apenas corpo a corpo
                // Por enquanto mantém comportamento agressivo do super.update()
            }
        }
    }
}

// --- CLASSE ANIMAL ---
class Animal {
    constructor(worldX, type) {
        this.worldX = worldX;
        this.type = type; // 'sheep' ou 'rabbit'
        this.health = type === 'sheep' ? 100 : (type === 'rabbit' ? 40 : (type === 'bull' ? 150 : 120));
        this.isDead = false;
        this.isAggressive = false;
        this.deathTime = null;
        this.facing = Math.random() > 0.5 ? 'right' : 'left';
        this.velX = 0;
        this.jumpCycle = 0; // Controlador da senoide do pulo
        this.fleeTimer = 0; // Timer para fuga após hit
        this.state = Math.random() > 0.5 ? 'walk' : 'idle';
        this.jumpTimer = 0;
        this.speedMultiplier = type === 'rabbit' ? (0.8 + Math.random() * 0.6) : (0.7 + Math.random() * 0.5);
        
        this.isFrozen = false;
        this.iceHP = 0;
        this.frozenTimer = 0;

        this.element = document.createElement('div');
        this.element.className = `animal ${this.type}`;
        this.element.innerHTML = `
            <div class="animal-body">
                ${type === 'sheep' ? '<div class="wool-extra"></div>' : ''}
                <div class="tail"></div>
                <div class="animal-head">
                    ${type === 'bull' ? '<div class="horns"></div>' : ''}
                    ${(type === 'cow' || type === 'bull') ? '<div class="snout"></div>' : ''}
                    ${type === 'sheep' ? '<div class="sheep-ears"></div>' : 
                      (type === 'rabbit' ? '<div class="ears"></div>' : '<div class="cow-ears"></div>')}
                    <div class="eye"></div>
                </div>
                ${type !== 'rabbit' ? `
                <div class="animal-legs">
                    <div class="a-leg"></div><div class="a-leg"></div>
                    <div class="a-leg"></div><div class="a-leg"></div>
                </div>` : ''}
            </div>`;

        if (this.type === 'rabbit') {
            const rabbitColors = ['#FFFFFF', '#8D6E63', '#212121', '#d3ccab', '#D7CCC8', '#E0E0E0', '#BCAAA4', '#000000'];
            const base = rabbitColors[Math.floor(Math.random() * rabbitColors.length)];
            this.element.style.setProperty('--animal-color', base);
            if (Math.random() > 0.4) {
                this.element.classList.add(Math.random() > 0.5 ? 'spots' : 'stained');
            }
        }

        if (this.type === 'cow' || this.type === 'bull') {
            const baseColors = ['#f5f5f5', '#8D6E63', '#5D4037', '#222222', '#D7CCC8'];
            const spotColors = ['#333333', '#f5f5f5', '#000000', '#5D4037'];
            const base = baseColors[Math.floor(Math.random() * baseColors.length)];
            const spot = spotColors[Math.floor(Math.random() * spotColors.length)];
            this.element.style.setProperty('--animal-color', base);
            this.element.style.setProperty('--spot-color', spot);
            if (Math.random() > 0.4) this.element.classList.add('spots');
        }
        document.getElementById('game-container').appendChild(this.element);
    }

    takeDamage(amount, sourceX, isIceShot = false) {
        if (this.isDead) return;

        if (isIceShot) {
            this.isFrozen = true; // Congela o animal
            this.iceHP = 2; // Precisa de 2 golpes para quebrar o gelo
            // Não define frozenTimer, pois queremos que fique congelado para sempre.
            this.element.classList.add('frozen');
            return;
        }

        if (this.isFrozen) {
            this.iceHP--;
            const animalGroundY = canvas.height - 40 - (this.type === 'sheep' ? 35 : (this.type === 'rabbit' ? 15 : 45));
            const currentY = (this.worldY || animalGroundY);
            spawnIceShatter(this.worldX + (this.type === 'sheep' ? 16 : 8), currentY + 10, 8, 2); // Ajusta a posição da partícula
            if (this.iceHP <= 0) {
                spawnIceShatter(this.worldX, currentY, 25, 5);
                this.takeDamage(100, sourceX);
            }
            return;
        }

        this.health -= amount;
        this.element.classList.add('hit-flash');
        setTimeout(() => this.element.classList.remove('hit-flash'), 100);

        if (this.type === 'bull') {
            this.isAggressive = true;
            this.state = 'run';
        } else {
            // Vacas, Ovelhas e Coelhos agora fogem por um tempo fixo
            this.fleeTimer = (5 + Math.random() * 4) * 60; // 5 a 9 segundos
            this.velX = (this.worldX > sourceX ? 8 : -8);
            this.state = 'run';
        }

        if (this.health <= 0) {
            this.isDead = true;
            spawnPixelExplosion(this.worldX, canvas.height - 60);
            this.element.remove();
            
            // Drop de carne (quantia aleatória entre 1 e 4)
            const meatCount = 1 + Math.floor(Math.random() * 4);
            for(let i = 0; i < meatCount; i++) {
                droppedItems.push(new DroppedItem(this.worldX, canvas.height - 60, 'meat'));
            }
        }
    }

    update() {
        if (this.isDead) return;
        
        if (this.isFrozen) {
            this.frozenTimer--;
            if (this.frozenTimer <= 0) {
                this.isFrozen = false;
                this.element.classList.remove('frozen');
            }

            // Física de queda para animais congelados
            const animalGroundY = canvas.height - 40 - (this.type === 'sheep' ? 35 : (this.type === 'rabbit' ? 15 : 45));
            if (this.worldY < animalGroundY) {
                this.velY = (this.velY || 0) + 0.6;
                this.worldY = (this.worldY || animalGroundY) + this.velY;
                if (this.worldY >= animalGroundY) {
                    this.worldY = animalGroundY;
                    this.velY = 0;
                }
            }

            const screenX = this.worldX - scrollOffset;
            const drawY = (this.worldY || animalGroundY) + vScrollOffset;
            this.element.style.left = `${screenX}px`;
            this.element.style.top = `${drawY}px`;
            return;
        }

        const playerCenterX = player.pos.x + 18 + scrollOffset;
        const animalY = canvas.height - 40 - (this.type === 'sheep' ? 35 : (this.type === 'rabbit' ? 15 : 45));
        const dx = playerCenterX - this.worldX;
        
        // Detectar NPC aldeão mais próximo (para coelhos)
        const nearestNPC = npcs.find(n => !n.isZombie && !n.isWitch && !n.isDead && Math.abs(n.worldX - this.worldX) < 150);
        const dy = player.pos.y + 40 - animalY;
        const distToPlayer = Math.sqrt(dx*dx + dy*dy);

        let jumpY = 0;
        
        // IA de Fuga / Ataque
        if (this.type === 'bull' && this.isAggressive) {
            if (distToPlayer < 800) {
                this.state = 'run';
                this.facing = dx > 0 ? 'right' : 'left';
                this.velX = Math.sign(dx) * 6.5 * this.speedMultiplier;
                
                if (distToPlayer < 50) {
                    player.takeDamage(15, this.worldX);
                    player.vel.x = Math.sign(dx) * 22;
                    player.vel.y = -6;
                    this.isAggressive = false;
                }
            } else {
                this.isAggressive = false;
            }
        } else if ((this.fleeTimer > 0) || (this.type === 'rabbit' && (distToPlayer < 300 || nearestNPC))) {
            // IA Inteligente para o Coelho: Foge para onde houver menos ameaças
            this.state = 'run';
            
            if (this.type === 'rabbit') {
                let leftThreats = 0;
                let rightThreats = 0;
                const scanRadius = 400;

                // Coleta todas as ameaças (players e NPCs não-monstros)
                const threats = [];
                if (!player.isDead) threats.push(player.pos.x + scrollOffset);
                if (isMultiplayer && player2 && !player2.isDead) threats.push(player2.pos.x + scrollOffset);
                npcs.forEach(n => { if (!n.isDead && !n.isZombie && !n.isWitch && !n.isInside) threats.push(n.worldX); });

                threats.forEach(tx => {
                    if (tx < this.worldX && tx > this.worldX - scanRadius) leftThreats++;
                    if (tx > this.worldX && tx < this.worldX + scanRadius) rightThreats++;
                });

                // Foge para o lado oposto à maior concentração de ameaças
                const dir = leftThreats >= rightThreats ? 1 : -1;
                this.facing = dir > 0 ? 'right' : 'left';
                this.velX = dir * 6 * this.speedMultiplier;
            } else {
                const threatX = nearestNPC ? nearestNPC.worldX : playerCenterX;
                this.velX = Math.sign(this.worldX - threatX) * 4 * this.speedMultiplier;
                this.facing = this.velX > 0 ? 'right' : 'left'; // Vira para a direção da fuga
            }
        } else {
            // Comportamento calmo
            // Aumentada a frequência de mudança de estado e direção
            if (Math.random() < 0.04) this.facing = this.facing === 'right' ? 'left' : 'right';
            if (Math.random() < 0.06) this.state = this.state === 'idle' ? 'walk' : 'idle'; 
            
            if (this.state === 'walk') {
                // Coelhos andam mais rápido que ovelhas e vacas mesmo calmos
                const speed = (this.type === 'rabbit' ? 2.2 : (this.type === 'sheep' ? 1.2 : 1.8)) * this.speedMultiplier;
                this.velX = (this.facing === 'right' ? speed : -speed);
            } else {
                this.velX = 0;
            }
        }

        if (this.fleeTimer > 0) this.fleeTimer--;

        // Pulo do coelho (agora pula via código para um efeito de saltito real e fluido)
        if (this.type === 'rabbit' && this.state !== 'idle') {
            this.jumpCycle += (this.state === 'run' ? 0.3 : 0.15) * this.speedMultiplier;
            jumpY = Math.abs(Math.sin(this.jumpCycle)) * -12;
        }

        this.worldX += this.velX;
        // Impede que o animal saia do mapa e faz ele virar para o lado oposto
        if (this.worldX < 0) { this.worldX = 0; this.facing = 'right'; }

        const screenX = this.worldX - scrollOffset;
        const groundY = (canvas.height - 40 - (this.type === 'sheep' ? 35 : (this.type === 'rabbit' ? 15 : 45))) + jumpY + vScrollOffset;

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
        this.attackCooldown = savedData ? savedData.attackCooldown : 0;
        this.attackCooldown = 0;
        this.isPunching = false;
        this.talkCooldown = 0; // Cooldown para não conversar o tempo todo
        this.deathTime = (savedData && savedData.isDead) ? (savedData.deathTime || (performance.now() - startTime)) : null;
        this.equippedItem = null; // Inicializa o item equipado do NPC
        this.memoryTimer = 0; // Timer para persistência da agressividade
        this.target = null;
        this.isDead = false;
        this.isZombie = !!(savedData && savedData.isZombie);
        this.isWitch = !!(savedData && savedData.isWitch);
        this.velY = 0;
        this.onGround = true;
        this.health = (savedData && savedData.health !== undefined) ? savedData.health : 100;
        this.hitTimer = 0;
        this.flyY = 0; // Oscilação do voo
        
        this.isFrozen = false;
        this.iceHP = 0; // HP do gelo que o envolve

        // Propriedades específicas da Bruxa
        this.isFlying = false;
        this.flyingHeight = 150; // Altura padrão de voo acima do chão
        this.descendSpeed = 3;
        this.ascendSpeed = 3;
        this.groundedY = 0; // Será calculado após hitboxHeight

        // Define o multiplicador de velocidade (Zumbis não podem ultrapassar a velocidade base atual)
        this.speedMultiplier = (savedData && savedData.speedMultiplier) ? savedData.speedMultiplier : 
            (this.isZombie ? 0.7 + Math.random() * 0.3 : (this.isWitch ? 1.2 : 0.8 + Math.random() * 0.5));

        if (savedData && savedData.visuals) {
            this.colors = savedData.visuals.colors;
            this.hairType = savedData.visuals.hairType;
            this.gender = savedData.visuals.gender;
            this.dressColor = savedData.visuals.dressColor;
            this.bodyType = savedData.visuals.bodyType || 'slender';
            this.equippedItem = savedData.equippedItem || null; // Carrega o item equipado do NPC
            this.dressPattern = savedData.visuals.dressPattern;
            this.profession = savedData.visuals.profession || 'villager';
            this.woodCount = savedData.visuals.woodCount || 0;

            if (this.gender === 'male' && femaleHairs.includes(this.hairType)) this.hairType = 'hair-short';
            if (this.gender === 'female' && maleHairs.includes(this.hairType)) this.hairType = 'hair-shoulder';
            
            // Carrega altura e tipo de corpo
            this.hTorso = savedData.visuals.hTorso;
            this.hLegs = savedData.visuals.hLegs;
            this.bodyType = savedData.visuals.bodyType || 'slender';
        } else {
            if (this.isWitch) {
                this.gender = 'female'; // Bruxa é sempre feminina
                this.hTorso = [6, 8, 10][Math.floor(Math.random() * 3)];
                this.hLegs = [6, 8, 10][Math.floor(Math.random() * 3)];
                this.bodyType = ['thin', 'slender', 'large'][Math.floor(Math.random() * 3)];
                this.colors = {
                    skin: skinColors[Math.floor(Math.random() * skinColors.length)], // Pele aleatória
                    hair: hairColors[Math.floor(Math.random() * hairColors.length)], // Cabelo aleatório
                    shirt: '#4A148C' // Sempre Roxo Escuro
                };
                this.dressPattern = 'solid'; // Sempre Sólido
                this.hairType = femaleHairs[Math.floor(Math.random() * femaleHairs.length)];
                this.isFlying = true; // Bruxas começam voando
                this.behavior = 'descending'; // Comportamento inicial: descer
                this.targetWorldY = this.groundedY; // Define o alvo da descida inicial como o chão
            } else {
                // Lógica de geração para NPCs normais/zumbis
                this.gender = Math.random() < 0.6 ? 'male' : 'female';
                this.profession = 'villager';
                if (this.gender === 'male') {
                    this.profession = Math.random() < 0.2 ? 'lumberjack' : (Math.random() < 0.1 ? 'crafter' : 'villager');
                }
                this.hTorso = [6, 8, 10][Math.floor(Math.random() * 3)];
                this.hLegs = [6, 8, 10][Math.floor(Math.random() * 3)];
                this.bodyType = ['thin', 'slender', 'large'][Math.floor(Math.random() * 3)];
                this.woodCount = 0;
                const skinBase = this.isZombie ? zombieSkinColors : skinColors;
                this.colors = {
                    skin: skinBase[Math.floor(Math.random() * skinBase.length)],
                    hair: hairColors[Math.floor(Math.random() * hairColors.length)]
                };
                if (this.gender === 'female') {
                    this.colors.shirt = shirtColors[Math.floor(Math.random() * shirtColors.length)];
                    this.dressPattern = dressPatterns[Math.floor(Math.random() * dressPatterns.length)];
                    this.hairType = femaleHairs[Math.floor(Math.random() * femaleHairs.length)];
                } else {
                    this.colors.shirt = shirtColors[Math.floor(Math.random() * shirtColors.length)];
                    this.colors.pants = pantsColors[Math.floor(Math.random() * pantsColors.length)];
                    this.hairType = maleHairs[Math.floor(Math.random() * maleHairs.length)];
                    
                    if (!this.isZombie && !this.isWitch) {
                        if (this.profession === 'lumberjack' || this.profession === 'crafter') this.equippedItem = 'axe';
                        else if (Math.random() < 0.2) this.equippedItem = 'sword';
                    }
                }
            }
        }

        this.hitboxHeight = (8 + this.hTorso + this.hLegs) * 3;
        this.isDead = savedData ? savedData.isDead : false;

        this.velX = Math.random() > 0.5 ? 1 : -1;
        this.state = 'idle';
        this.talkingTimer = 0;
        this.task = 'searching';
        this.taskTimer = 0;
        this.targetTree = null;

        // Posição Y inicial no mundo
        this.groundedY = canvas.height - this.hitboxHeight - 40;
        this.worldY = this.isWitch ? (this.groundedY - this.flyingHeight) : this.groundedY;
        this.facing = this.velX > 0 ? 'right' : 'left';
        
        this.element = document.createElement('div');
        this.element.className = `character ${this.gender} ${this.isZombie ? 'zombie' : ''} ${this.isWitch ? 'witch' : ''}`;
        this.element.innerHTML = `
            <div class="upper-part">
                <div class="head"><div class="hair"></div></div>
                <div class="torso"></div>
                ${this.isWitch ? '<div class="broom"></div>' : ''}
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
        let bodyMetrics = { w: 8, x: 2 }; 
        if (this.bodyType === 'thin') bodyMetrics = { w: 6, x: 3 };
        if (this.bodyType === 'large') bodyMetrics = { w: 10, x: 1 };

        this.element.style.setProperty('--w-torso', bodyMetrics.w);
        this.element.style.setProperty('--x-torso', bodyMetrics.x);
        this.element.style.setProperty('--x-arm-r', bodyMetrics.w);
        this.element.style.setProperty('--x-hand', bodyMetrics.w + 1);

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
        this.isFrozen = false;
    }

    takeDamage(amount, sourceX, attacker, isIceShot = false) {
        if (this.isDead) return;

        if (isIceShot) {
            this.isFrozen = true; // Congela o NPC
            this.iceHP = 3; // Precisa de 3 golpes para quebrar o gelo
            this.element.classList.add('frozen');
            if (this.isWitch && this.isFlying) { // Bruxas congeladas caem
                this.isFlying = false;
                this.velY = 8;
            }
            return;
        }

        if (this.isFrozen) {
            this.iceHP--;
            this.hitTimer = 5;
            spawnIceShatter(this.worldX + 18, this.worldY + this.hitboxHeight / 2, 8, 2); // Pixels pequenos no hit
            if (this.iceHP <= 0) {
                spawnIceShatter(this.worldX + 18, this.worldY + 40, 30, 6); // Pixels grandes na quebra
                this.isFrozen = false;
                this.element.classList.remove('frozen');
                this.wasFrozenOnDeath = true;
                this.takeDamage(100, sourceX, attacker); // Morre instantaneamente ao quebrar
            }
            return;
        }

        // Factions: Monstros não se atacam
            const isMonster = (n) => n && (n.isZombie || n.isWitch);
        if (isMonster(this) && isMonster(attacker)) return;

        this.health = Math.max(0, this.health - amount);
        this.hitTimer = 10;
        
        // Se for atacado por um zumbi ou se o alvo atual morreu, muda o foco
        if (!this.target || this.target.isDead || (attacker && (attacker.isZombie || attacker.isWitch))) {
            this.target = attacker;
        }

        // Se a vida cair abaixo de 20 (2 corações), o NPC fica com medo e foge para casa
        if (this.health < 20) {
            this.behavior = 'scared';
        }
        // Reação ao ser agredido (Aldeões não defendem Zumbis)
        else if ((this.behavior === 'normal' || this.behavior === 'talking') && !this.isZombie && !this.isWitch) {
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
            spawnPixelExplosion(this.worldX, this.worldY + 40);
            this.element.remove();

            if (this.wasFrozenOnDeath) {
                const iceCount = 2 + Math.floor(Math.random() * 2);
                for(let i = 0; i < iceCount; i++) {
                    droppedItems.push(new DroppedItem(this.worldX + 18, this.worldY + 40, 'ice'));
                }
            }

            if (this.isWitch) {
                droppedItems.push(new DroppedItem(this.worldX, this.worldY, 'wand'));
                droppedItems.push(new DroppedItem(this.worldX, this.worldY, 'broom'));
            }
            
            if (this.isZombie) {
                const rotCount = Math.floor(Math.random() * 4); // 0 a 3
                const boneCount = Math.floor(Math.random() * 4); // 0 a 3
                for(let i = 0; i < rotCount; i++) {
                    droppedItems.push(new DroppedItem(this.worldX, this.worldY + 40, 'rotten_meat'));
                }
                for(let i = 0; i < boneCount; i++) {
                    droppedItems.push(new DroppedItem(this.worldX, this.worldY + 40, 'bone'));
                }
            }
        }
    }

    triggerReaction(sourceX, attacker) {
        if (this.isDead || this.behavior !== 'normal') return;
        this.behavior = Math.random() < 0.8 ? 'aggressive' : 'scared'; // Testemunhas também são mais valentes
        this.target = attacker;
        if (attacker === player) this.memoryOfPlayer = true;
    }

    handleProfessionalTask(allNpcs) {
        if (this.taskTimer > 0) {
            this.taskTimer--;
            if (this.task === 'resting' && this.taskTimer <= 0) {
                this.task = 'searching';
            }
            return;
        }

        switch(this.task) {
            case 'searching':
                // Primeiro, procurar se há madeira solta no chão por perto
                let nearestItem = null;
                let minItemDist = 800;
                droppedItems.forEach(item => {
                    if (item.type === 'wood' && !item.collected) {
                        const d = Math.abs(item.worldX - this.worldX);
                        if (d < minItemDist) { minItemDist = d; nearestItem = item; }
                    }
                });

                if (nearestItem) {
                    this.targetItem = nearestItem;
                    this.task = 'walking_to_item';
                    return;
                }

                let nearest = null;
                let minDist = 1500;
                sceneryItems.forEach(s => {
                    if (s.type === 'tree' && !s.isCut && !s.isFalling) {
                        // Verifica se outro NPC já está indo para esta árvore ou se o jogador está perto dela batendo
                        const isTargetedByOther = allNpcs.some(n => n !== this && n.targetTree === s);
                        const playerWorldX = player.pos.x + scrollOffset;
                        const isPlayerChopping = player.isPunching && Math.abs(s.worldX - playerWorldX) < 100;

                        if (!isTargetedByOther && !isPlayerChopping) {
                            const d = Math.abs(s.worldX - this.worldX);
                            if (d < minDist) { minDist = d; nearest = s; }
                        }
                    }
                });
                if (nearest) {
                    this.targetTree = nearest;
                    this.task = 'walking_to_tree';
                } else {
                    this.task = 'resting'; // Pequena pausa se não achar nada
                    this.taskTimer = 120;
                }
                break;

            case 'walking_to_item':
                if (!this.targetItem || this.targetItem.collected) {
                    this.task = 'searching';
                    return;
                }
                const distItem = this.targetItem.worldX - this.worldX;
                if (Math.abs(distItem) > 15) {
                    this.worldX += Math.sign(distItem) * 2.5 * this.speedMultiplier;
                    this.facing = distItem > 0 ? 'right' : 'left';
                    this.state = 'walk';
                } else {
                    this.targetItem.collected = true;
                    this.woodCount++;
                    this.task = 'searching';
                }
                break;

            case 'walking_to_tree':
                const pX = player.pos.x + scrollOffset;
                // Se a árvore sumir ou o jogador começar a bater nela no meio do caminho, o NPC desiste
                if (!this.targetTree || this.targetTree.isCut || this.targetTree.isFalling || 
                   (player.isPunching && Math.abs(this.targetTree.worldX - pX) < 80)) {
                    this.targetTree = null;
                    this.task = 'searching';
                    return;
                }
                const dist = this.targetTree.worldX - this.worldX;
                if (Math.abs(dist) > 30) {
                    this.worldX += Math.sign(dist) * 2 * this.speedMultiplier;
                    this.facing = dist > 0 ? 'right' : 'left';
                    this.state = 'walk';
                } else {
                    this.task = 'chopping';
                }
                break;

            case 'chopping':
                if (!this.targetTree || this.targetTree.isCut || this.targetTree.isFalling) {
                    this.woodCount += 2;
                    if (this.profession === 'crafter' && this.woodCount >= 2) {
                        this.equippedItem = 'sword';
                        this.profession = 'villager'; 
                        this.task = 'resting';
                        this.taskTimer = 180;
                    } else {
                        this.task = 'resting';
                        this.taskTimer = 60; // Descansa apenas 1 segundo antes de procurar a próxima
                    }
                    return;
                }
                this.state = 'idle';
                if (this.attackCooldown <= 0) {
                    this.isPunching = true;
                    this.targetTree.takeHit(5);
                    this.attackCooldown = 60;
                    setTimeout(() => { if(!this.isDead) this.isPunching = false; }, 200);
                }
                break;
        }
    }

    update(allNpcs) {
        // 1. Verificação de Morte (Unificada no topo)
        if (this.isDead) return;

        // Lógica de Congelamento
        if (this.isFrozen) {
            // Se congelado, não faz nada além de renderizar o estado de congelamento.
            // O descongelamento agora é manual (quebrando o gelo).
            
            this.state = 'idle'; // Garante que a classe CSS seja idle (sem animação de caminhada)

            // Física de queda enquanto congelado (Estátua caindo)
            if (this.worldY < this.groundedY) {
                this.velY += 0.6;
                this.worldY += this.velY;
                if (this.worldY >= this.groundedY) {
                    this.worldY = this.groundedY;
                    this.velY = 0;
                }
            }

            const holdingItemClass = this.equippedItem ? 'holding-item' : '';
            const patternClass = this.gender === 'female' ? (this.dressPattern || 'solid') : '';
            const npcClasses = `${this.isZombie ? 'zombie' : ''} ${this.isWitch ? 'witch' : ''}`;
            this.renderNPC(npcClasses, patternClass, holdingItemClass);
            return;
        }
        
        // Física básica para NPCs (Gravidade e Pulo)
        if (!this.isWitch || !this.isFlying) {
            this.velY += 0.6; // Gravidade
            this.worldY += this.velY;
            if (this.worldY >= this.groundedY) {
                this.worldY = this.groundedY;
                this.velY = 0;
                this.onGround = true;
            }
        }

        // Garante que zumbis nunca fiquem marcados como "dentro de casa"
        if (this.isZombie) this.isInside = false; // Witches manage their own 'isInside' logic

        // Lógica Específica de Bruxa
        if (this.isWitch) {
            let target = null;

            // Busca o jogador mais próximo (Suporte a Multiplayer e mira no centro)
            let potentialTargets = [];
            if (!player.isDead) potentialTargets.push(player);
            if (isMultiplayer && player2 && !player2.isDead) potentialTargets.push(player2);

            let minDist = 9999;
            potentialTargets.forEach(p => {
                const pCX = p.pos.x + 18 + scrollOffset;
                const d = Math.abs(pCX - (this.worldX + 18));
                if (d < minDist) {
                    minDist = d;
                    target = { worldX: pCX, worldY: p.pos.y + 40, obj: p };
                }
            });

            // Distância calculada do centro ao centro para precisão
            const distToTarget = target ? Math.abs((this.worldX + 18) - target.worldX) : Infinity; // Sempre sabe onde o player está
            
            // --- Máquina de Estados de Comportamento da Bruxa ---
            if (this.behavior === 'descending') {
                this.isFlying = true;
                if (this.worldY < this.groundedY) { // Descendo até o chão
                    this.worldY += this.descendSpeed;
                    this.state = 'walk'; // Usa animação de movimento para descer
                } else {
                    this.worldY = this.groundedY; // Atingiu o chão
                    this.isFlying = false;
                    this.behavior = 'aggressive'; // Ao chegar no chão, se torna agressiva
                    this.state = 'idle';
                }
            } else if (this.health < 30 && this.behavior !== 'fleeing') {
                // Comportamento de fuga ativado
                this.behavior = 'fleeing';
                this.isFlying = true;
                this.targetWorldY = this.groundedY - this.flyingHeight - 100; // Voa mais alto para escapar
            } // O else if (this.behavior === 'fleeing') é tratado abaixo

            if (this.behavior === 'fleeing') {
                // Ascende
                if (this.worldY > this.targetWorldY) {
                    this.worldY -= this.ascendSpeed;
                }
                // Move-se para longe do jogador
                const fleeDirection = Math.sign(this.worldX - (player.pos.x + scrollOffset));
                this.worldX += fleeDirection * 5 * this.speedMultiplier; // Fuga mais rápida
                this.facing = fleeDirection > 0 ? 'right' : 'left';
                this.state = 'walk'; // Usa animação de movimento para voar
            } else if (this.isFlying) {
                // Bruxa está voando (agressiva ou voo normal)
                // Mantém a altura de voo
                if (this.worldY < this.groundedY - this.flyingHeight) {
                    this.worldY += this.ascendSpeed;
                } else if (this.worldY > this.groundedY - this.flyingHeight) {
                    this.worldY -= this.descendSpeed;
                }
                
                this.flyY = Math.sin(performance.now() * 0.005) * 20; // Oscilação visual
                
                if (target) { // Sempre persegue o player se ele estiver vivo
                    const dir = target.worldX - this.worldX;
                    this.facing = dir > 0 ? 'right' : 'left';
                    
                    // Aproxima-se se estiver longe, mantém distância para atacar
                    if (distToTarget > 300) { // Bruxa ataca de longe, então mantém distância
                        this.worldX += Math.sign(dir) * 4 * this.speedMultiplier; // Move mais rápido para fechar a distância
                        this.state = 'walk';
                    } else {
                        this.state = 'idle';
                        // Ataque de Magia
                        if (this.attackCooldown <= 0) {
                            this.isPunching = true;
                            setTimeout(() => {
                                if (this.isDead || !target.obj || target.obj.isDead) {
                                    this.isPunching = false;
                                    return;
                                }
                                // Origem do projétil: posição da mão da bruxa (coordenadas do mundo)
                                const projectileStartX = this.worldX + (this.facing === 'right' ? 30 : -10); // Aprox. X da mão
                                const projectileStartY = this.worldY + 30; // Aprox. Y da mão
                                const liveTargetX = target.obj.pos.x + 18 + scrollOffset;
                                const liveTargetY = target.obj.pos.y + 40;
                                projectiles.push(new MagicProjectile(projectileStartX, projectileStartY, liveTargetX, liveTargetY, this));
                                this.isPunching = false;
                            }, 300);
                            this.attackCooldown = 120;
                        }
                    }
                } else {
                    // Voo errante se não tiver alvo
                    if (Math.random() < 0.01) this.velX *= -1; // Movimento errante se não houver player vivo
                    this.worldX += this.velX * 2;
                    this.state = 'walk';
                    this.facing = this.velX > 0 ? 'right' : 'left';
                }
            } else { // Bruxa está no chão (andando)
                this.worldY = this.groundedY; // Garante que a bruxa esteja no chão
                // Se o jogador estiver por perto, tenta voar e atacar
                if (target && this.behavior !== 'fleeing') { 
                    this.isFlying = true;
                    this.targetWorldY = this.groundedY - this.flyingHeight; // Alvo para ascender
                    this.behavior = 'aggressive'; // Muda para agressivo ao voar e atacar
                } else {
                    // Lógica normal de caminhada de NPC no chão
                    if (Math.random() < 0.01) this.velX *= -1;
                    this.worldX += this.velX * 1.5 * this.speedMultiplier;
                    this.state = 'walk';
                    this.facing = this.velX > 0 ? 'right' : 'left';
                }
            }

            if (this.attackCooldown > 0) this.attackCooldown--;
            if (this.hitTimer > 0) this.hitTimer--;

            // Renderização da Bruxa
            const screenX = this.worldX - scrollOffset;
            const screenY = this.worldY + (this.isFlying ? this.flyY : 0) + vScrollOffset; // Aplica oscilação e scroll vertical
            this.element.className = `character ${this.gender} witch ${this.state} ${this.facing === 'left' ? 'facing-left' : ''} ${this.hitTimer > 0 ? 'hit-flash' : ''} ${this.isPunching ? 'punching' : ''} ${this.isFlying ? 'flying' : ''}`; // Adiciona classe 'flying'
            this.element.style.left = `${screenX}px`;
            this.element.style.top = `${screenY}px`;
            this.element.style.display = (screenX < -200 || screenX > canvas.width + 200) ? 'none' : 'block';
            return;
        }

        // --- Lógica para NPCs normais e Zumbis (abaixo) ---

        // Prioridade de alvo agressivo: Se houver zumbi perto, foca nele
        if (this.behavior === 'aggressive' && !this.isZombie && !this.isWitch && (!this.target || this.target.isDead)) {
            const nearbyThreat = allNpcs.find(n => (n.isZombie || n.isWitch) && !n.isDead && Math.abs(n.worldX - this.worldX) < 500);
            if (nearbyThreat) this.target = nearbyThreat;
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
                this.worldX += escapeDir * 8 * this.speedMultiplier; // Fuga muito mais rápida ao amanhecer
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

                // Prioriza o jogador se ele estiver vivo
                if (!player.isDead) {
                    target = { x: player.pos.x + scrollOffset, obj: player };
                }
                // Se multiplayer, verifica se player2 está mais perto
                if (isMultiplayer && player2 && !player2.isDead) {
                    if (!target || Math.abs(this.worldX - (player2.pos.x + scrollOffset)) < Math.abs(this.worldX - target.x)) {
                        target = { x: player2.pos.x + scrollOffset, obj: player2 };
                    }
                }

                if (target) { // Se há um jogador vivo, ele é o alvo principal
                    const targetY = target.obj === player ? player.pos.y : target.obj.pos.y; // Usa pos.y para players
                    const distY = Math.abs(this.worldY - targetY);
                    const dir = target.x - this.worldX;
                    this.facing = dir > 0 ? 'right' : 'left';

                    let effectiveAttackRange = 40; // Alcance padrão para atacar outros NPCs
                    let isTargetFlying = (target.obj === player || target.obj === player2) && target.obj.isFlying;

                    // Se o alvo for o jogador
                    if (target.obj === player || (isMultiplayer && target.obj === player2)) {
                        if (isTargetFlying) {
                            effectiveAttackRange = 20; // Zumbis tentam ficar embaixo do player voador
                            if (this.onGround && Math.random() < 0.05) { this.velY = -12; this.onGround = false; } // Tenta pular
                        } else {
                            effectiveAttackRange = 4; // Zumbis só atacam o jogador no chão se estiverem a 4px
                        }
                    }
                    // Se a distância for maior que o alcance efetivo, o zumbi se move
                    if (Math.abs(dir) > effectiveAttackRange) {
                        this.worldX += Math.sign(dir) * 2 * this.speedMultiplier;
                        this.state = 'walk';
                    } else { // Caso contrário, o zumbi está no alcance e tenta atacar
                        this.state = 'idle';
                        if (this.attackCooldown <= 0 && Math.abs(dir) <= effectiveAttackRange && distY < 70) {
                            target.obj.takeDamage(5, this.worldX, this);
                            this.attackCooldown = 80;
                        }
                    }
                } else { // Nenhum jogador vivo, busca outros NPCs ou vagueia
                    let targetNPC = null;
                    let minDistNPC = 600; // Raio de visão para outros NPCs
                    allNpcs.forEach(n => {
                        if (!n.isDead && !n.isZombie && !n.isWitch && !n.isInside) { // Ignora monstros e quem está em casa
                            const d = Math.abs(this.worldX - n.worldX);
                            if (d < minDistNPC) {
                                minDistNPC = d;
                                targetNPC = { x: n.worldX, obj: n };
                            }
                        }
                    });

                    if (targetNPC) {
                        const targetY = targetNPC.obj.worldY;
                        const distY = Math.abs(this.worldY - targetY);
                        const dir = targetNPC.x - this.worldX;
                        this.facing = dir > 0 ? 'right' : 'left';

                        if (Math.abs(dir) > 40) { // Move em direção ao NPC
                            this.worldX += Math.sign(dir) * 2 * this.speedMultiplier;
                            this.state = 'walk';
                        } else { // Ataca o NPC
                            this.state = 'idle';
                            if (this.attackCooldown <= 0 && distY < 70) {
                                targetNPC.obj.takeDamage(5, this.worldX, this);
                                this.attackCooldown = 80;
                            }
                        }
                    } else { // Vagueia se não tiver alvo
                        this.state = 'walk';
                        if (Math.random() < 0.02) this.velX *= -1;
                        this.worldX += this.velX * 1.5 * this.speedMultiplier;
                    }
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
            if (this.equippedItem && (this.behavior === 'aggressive' || this.behavior === 'scared' || this.isWitch || this.equippedItem === 'sword' || this.task === 'chopping')) {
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
                this.worldX += Math.sign(distHome) * 7 * this.speedMultiplier; // Fuga rápida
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
            // Prioriza ajudar o player se ele estiver sendo atacado por um monstro
            const monsterAttackingPlayer = allNpcs.find(n => (n.isZombie || n.isWitch) && !n.isDead && Math.abs(n.worldX - (player.pos.x + scrollOffset)) < 100);
            const currentTarget = monsterAttackingPlayer || this.target || player;
            
            const targetIsPlayer = (currentTarget === player);
            const targetDead = targetIsPlayer ? player.isDead : currentTarget.isDead;
            const targetIsFlying = targetIsPlayer && player.isFlying;

            if (targetDead) {
                this.behavior = 'normal';
                this.target = null;
            } else {
                const targetWorldX = targetIsPlayer ? (player.pos.x + scrollOffset) : (currentTarget.worldX || currentTarget.pos?.x + scrollOffset);
                const targetWorldY = targetIsPlayer ? player.pos.y : (currentTarget.worldY || currentTarget.pos?.y);
                const distToTarget = Math.abs(this.worldX - targetWorldX);
                const distToTargetY = Math.abs(this.worldY - targetWorldY);

                if (distToTarget < 500) {
                this.memoryTimer = 600; // Resetar memória (aprox 10 segundos)
                this.isInside = false;
                    const dir = targetWorldX - this.worldX;
                this.facing = dir > 0 ? 'right' : 'left';

                let effectiveRange = targetIsFlying ? 20 : 40;

                    if (distToTarget > effectiveRange) {
                    this.worldX += Math.sign(dir) * 5 * this.speedMultiplier; // Velocidade de perseguição
                    this.state = 'walk';
                    
                    // Pula se o alvo estiver acima
                    const targetY = targetIsPlayer ? player.pos.y : (currentTarget.worldY || currentTarget.pos?.y);
                    if (this.onGround && targetY < this.worldY - 50 && Math.random() < 0.05) {
                        this.velY = -12;
                        this.onGround = false;
                    }
                } else {
                    this.state = 'idle';
                    if (this.attackCooldown <= 0 && distToTargetY < 70 && !targetIsFlying) {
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
                this.worldX += Math.sign(distToHome) * (this.memoryOfPlayer ? 6 : 2) * this.speedMultiplier;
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

            // DISTÂNCIA DE SEGURANÇA: Se o player estiver batendo por perto, o NPC para e espera
            const pWorldX = player.pos.x + scrollOffset;
            if (!this.isZombie && !this.isWitch && player.isPunching && Math.abs(this.worldX - pWorldX) < 160) {
                this.state = 'idle';
                return;
            }
            
            if (!this.isZombie && !this.isWitch && (this.profession === 'lumberjack' || this.profession === 'crafter')) {
                this.handleProfessionalTask(allNpcs);
            } else if (this.talkingTimer > 0) {
                this.state = 'talking';
                this.talkingTimer--;
            } else {
                this.state = 'walk';
                
                // Movimentação livre: NPCs podem ir para qualquer lugar
                if (Math.random() < 0.005) { // Chance pequena de mudar de direção aleatoriamente
                    this.velX *= -1;
                }

                this.worldX += this.velX * this.speedMultiplier;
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
        const screenY = this.worldY + vScrollOffset; // Usa a posição Y do mundo e scroll vertical

        this.element.className = `character ${this.gender} ${zombieClass} ${patternClass} ${holdingItemClass} ${this.state} ${this.behavior} ${this.facing === 'left' ? 'facing-left' : ''} ${this.hitTimer > 0 ? 'hit-flash' : ''}`;
        if (this.isFrozen) this.element.classList.add('frozen');
        this.element.style.left = `${screenX}px`;
        this.element.style.top = `${screenY}px`;

        // Esconde se estiver dentro de casa. Caso contrário, sempre visível para que possa se mover de longe.
        this.element.style.display = (this.isInside) ? 'none' : 'block';
    }

    renderDead() {
        const screenX = this.worldX - scrollOffset;
        const screenY = this.worldY + vScrollOffset; // Usa a posição Y do mundo e scroll vertical
        const zombieClass = this.isZombie ? 'zombie' : '';
        this.element.className = `character dead ${this.gender} ${zombieClass} ${this.facing === 'left' ? 'facing-left' : ''} ${this.hitTimer > 0 ? 'hit-flash' : ''}`;
        this.element.style.left = `${screenX}px`;
        this.element.style.top = `${screenY}px`;
        this.element.style.display = (screenX < -100 || screenX > canvas.width + 100) ? 'none' : 'block';
        if (this.hitTimer > 0) this.hitTimer--;
    }
}

// Setup Death Screen
function setupDeathScreen(id) {
    const div = document.createElement('div');
    div.id = `death-screen-${id}`;
    div.className = 'death-screen';
    div.innerHTML = `
        <h1>JOGADOR ${id} MORREU</h1>
        <button onclick="player${id === 1 ? '' : '2'}.respawn()" class="btn-menu back" style="margin-top: 20px;">RESPAWN</button>
    `;
    document.getElementById('game-container').appendChild(div);
}
setupDeathScreen(1);
setupDeathScreen(2);
document.body.insertAdjacentHTML('beforeend', '<div id="poison-overlay"></div>');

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
            <h2 id="p-custom-label">Editando: Jogador 1</h2>
            <!-- Botões para alternar entre players no modo multiplayer -->
            <div id="player-toggle-container" style="display: flex; gap: 10px; margin-bottom: 15px;">
                <button class="btn-menu btn-edit-toggle" style="padding: 5px 10px; font-size: 14px;" onclick="switchPlayerEdit(1)">JOGADOR 1</button>
                <button class="btn-menu btn-edit-toggle" style="padding: 5px 10px; font-size: 14px; background: #5c6bc0;" id="btn-edit-p2" onclick="switchPlayerEdit(2)">JOGADOR 2</button>
            </div>

            <div class="avatar-preview">
                <div id="avatar-render" class="character idle">
                    <div class="upper-part">
                        <div class="head"><div class="hair"></div></div>
                        <div class="torso"></div>
                    </div>
                    <div class="leg leg-l"><div class="foot"></div></div><div class="leg leg-r"><div class="foot"></div></div>
                </div>
            </div>
            <div class="scrollable-options">
                <div class="option-row">
                    <span class="option-label">Altura</span>
                    <select id="sel-height" onchange="(currentPlayerCustomizing === 1 ? playerCustomization : player2Customization).height = this.value; updatePreview()">
                        <option value="medium">Médio</option>
                        <option value="low">Baixo</option>
                        <option value="high">Alto</option>
                    </select>
                </div>
                <div class="option-row">
                    <span class="option-label">Tipo de Corpo</span>
                    <select id="sel-body" onchange="(currentPlayerCustomizing === 1 ? playerCustomization : player2Customization).bodyType = this.value; updatePreview()">
                        <option value="thin">Magro</option>
                        <option value="slender" selected>Esbelto</option>
                        <option value="large">Grande</option>
                    </select>
                </div>
                <div class="option-row">
                    <span class="option-label">Gênero</span>
                    <select id="sel-gender" onchange="(currentPlayerCustomizing === 1 ? playerCustomization : player2Customization).gender = this.value; updateGenderUI(); updatePreview()">
                        <option value="male">Masculino</option>
                        <option value="female">Feminino</option>
                    </select>
                </div>
                <div class="option-row">
                    <span class="option-label">Cabelo</span>
                    <select id="sel-hair" onchange="(currentPlayerCustomizing === 1 ? playerCustomization : player2Customization).hairType = this.value; updatePreview()">
                        <option value="hair-short">Curto</option>
                        <option value="hair-shoulder">Por Cima do Ombro</option>
                        <option value="hair-bun">Coque</option>
                        <option value="hair-ponytail">Rabo de Cavalo</option>
                    </select>
                </div>
                <div class="option-row"><span class="option-label">Cor da Pele</span><div class="custom-grid" id="skin-colors-grid"></div></div>
                <div class="option-row"><span class="option-label" id="label-shirt-dress">Cor da Camisa/Vestido</span><div class="custom-grid" id="shirt-dress-colors-grid"></div></div>
                <div class="option-row"><span class="option-label">Cor do Cabelo</span><div class="custom-grid" id="hair-colors-grid"></div></div>
                <div id="pants-color-row" class="option-row">
                    <span class="option-label">Cor da Calça</span>
                    <div class="custom-grid" id="pants-colors-grid"></div>
                </div>
                <div id="dress-pattern-row" class="option-row" style="display: none; flex-direction: column; gap: 10px;">
                    <span class="option-label">Padrão do Vestido</span>
                    <select id="sel-pattern" onchange="(currentPlayerCustomizing === 1 ? playerCustomization : player2Customization).dressPattern = this.value; updatePreview()">
                        <option value="solid">Sólido</option>
                        <option value="flowers">Floral</option>
                        <option value="dots">Pontinhos</option>
                        <option value="stripes">Listras</option>
                    </select>
                </div>
                <button class="btn-menu" onclick="window.saveAvatarConfig()">CONFIRMAR E SALVAR</button>
            </div>
        </div>
        <div id="screen-account" class="menu-screen">
            <h2>CONTA E PROGRESSO</h2>
            <form class="account-form" onsubmit="event.preventDefault();">
                <input type="text" id="acc-user" placeholder="Usuário">
                <input type="password" id="acc-pass" placeholder="Senha">
                <button class="btn-menu" onclick="window.loadAccount()">LOGIN / CARREGAR</button>
                <button class="btn-menu secondary" id="btn-save-account" onclick="window.saveAccount()">REGISTRAR / SALVAR</button>
            </form>
            <button class="btn-menu back" id="btn-logout" onclick="window.logout()" style="display: none; background: #d84315;">SAIR DA CONTA (LOGOUT)</button>
            <button class="btn-menu back" onclick="switchScreen('screen-main')">VOLTAR</button>
        </div>
    `;
    document.body.appendChild(overlay);
    
    // Preenche as cores no grid
    renderColorGrid('skin-colors-grid', skinColors, 'skinColor');
    renderColorGrid('shirt-dress-colors-grid', shirtColors, 'shirtColor'); // Usa shirtColors para ambos, a lógica de gênero ajusta o dressColor
    renderColorGrid('hair-colors-grid', hairColors, 'hairColor');
    renderColorGrid('pants-colors-grid', pantsColors, 'pantsColor');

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
        newGameBtn.onclick = () => window.startNewGame(false);
        mainMenuButtonsContainer.appendChild(newGameBtn);

        const multiBtn = document.createElement('button');
        multiBtn.className = 'btn-menu secondary';
        multiBtn.innerText = 'MULTIJOGADOR (LOCAL)';
        multiBtn.onclick = () => window.startMultiplayerSetup();
        mainMenuButtonsContainer.appendChild(multiBtn);

        if (btnLogout) btnLogout.style.display = 'block';
        if (btnSaveAccount) btnSaveAccount.innerText = 'SALVAR PROGRESSO';
    } else {
        // Usuário Deslogado
        const newGameBtn = document.createElement('button');
        newGameBtn.className = 'btn-menu';
        newGameBtn.innerText = 'JOGAR'; // Aparece apenas JOGAR se não estiver logado
        newGameBtn.onclick = () => window.startNewGame(false);
        mainMenuButtonsContainer.appendChild(newGameBtn);

        const multiBtn = document.createElement('button');
        multiBtn.className = 'btn-menu secondary';
        multiBtn.innerText = 'MULTIJOGADOR (LOCAL)';
        multiBtn.onclick = () => window.startMultiplayerSetup();
        mainMenuButtonsContainer.appendChild(multiBtn);

        if (btnLogout) btnLogout.style.display = 'none';
        if (btnSaveAccount) btnSaveAccount.innerText = 'REGISTRAR / SALVAR';
    }
}

window.startMultiplayerSetup = function() {
    isMultiplayer = true;
    currentPlayerCustomizing = 1;
    // Mostra o seletor de player apenas no modo multiplayer
    const toggle = document.getElementById('player-toggle-container');
    if(toggle) toggle.style.display = 'flex';
    
    switchScreen('screen-avatar');
    syncMenuWithData();
    updatePreview();
}

const originalStartNewGame = window.startNewGame;
window.startNewGame = function(multi = false) {
    const overlay = document.getElementById('menu-overlay');
    overlay.style.transition = 'opacity 0.5s';
    overlay.style.opacity = '0';

    // Oculta todas as telas do menu para evitar sobreposição ao reativar o overlay futuramente
    document.querySelectorAll('.menu-screen').forEach(s => s.classList.remove('active'));

    setTimeout(() => {
        originalStartNewGame(multi);
        overlay.style.opacity = '1';
        overlay.style.display = 'none';
        gameState = 'playing';
        // Fecha o inventário caso tenha ficado aberto
        if (player && player.isInventoryOpen) toggleInventory(player);
    }, 500);
}

setupMenus();

function setupInventoryUI() {
    [1, 2].forEach(id => {
        const inv = document.createElement('div');
        inv.id = `inventory-overlay-${id}`;
        inv.className = 'inventory-overlay';
        inv.innerHTML = `
            <h3 style="margin-top:0; color:#4CAF50;">Jogador ${id}</h3>
            <div class="inventory-tabs">
                <button id="btn-tab-inv-${id}" class="tab-btn active" onclick="setInventoryTab('items', ${id})">Itens</button>
                <button id="btn-tab-craft-${id}" class="tab-btn" onclick="setInventoryTab('craft', ${id})">Criar</button>
            </div>
            <div id="inventory-content-${id}"></div>
            <p style="font-size: 10px; color: #888; margin-top: 10px;">
                ${id === 1 ? 'Tecla E' : 'Tecla 1'} para fechar
            </p>
        `;
        document.getElementById('game-container').appendChild(inv);
    });
}
setupInventoryUI();

// Inicializa UI de Vida
function setupHealthUI() {
    [1, 2].forEach(id => {
        const container = document.createElement('div');
        container.id = `health-bar-${id}`;
        container.className = 'health-bar';
        
        // Esconde a barra do player 2 se não estiver em multiplayer
        if (id === 2 && !isMultiplayer) container.style.display = 'none';

        for (let i = 0; i < 10; i++) {
            const heart = document.createElement('div');
            heart.className = 'heart';
            heart.innerHTML = `<div class="heart-fill" id="heart-${id}-${i}"></div>`;
            container.appendChild(heart);
        }
        document.getElementById('game-container').appendChild(container);
    });
}

function updateHealthUI(p) {
    if (!p) return;
    for (let i = 0; i < 10; i++) {
        const fill = document.getElementById(`heart-${p.id}-${i}`);
        if (!fill) continue;
        const heartValue = Math.max(0, Math.min(10, p.health - (i * 10)));
        fill.style.height = `${(heartValue / 10) * 100}%`;
    }
    
    // Garante que a barra 2 apareça ou suma dependendo do modo
    const bar2 = document.getElementById('health-bar-2');
    if (bar2) bar2.style.display = isMultiplayer ? 'flex' : 'none';
}

setupHealthUI();
if (player) updateHealthUI(player);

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
        toggleInventory(player);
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

const biomeRegions = [];
const sceneryItems = [];
const npcs = [];
const animals = [];
const projectiles = [];
const golems = [];
const smokeParticles = [];
const leafParticles = [];
const droppedItems = [];
const iceParticles = [];
const stars = [];

// Gerador de estrelas (bem espalhadas)
for (let i = 0; i < 200; i++) {
    stars.push(new Star());
}

// Inicializa partículas de clima
for (let i = 0; i < 150; i++) rainParticles.push(new RainDrop());
for (let i = 0; i < 100; i++) sandParticles.push(new SandParticle());
for (let i = 0; i < 150; i++) snowParticles.push(new SnowParticle());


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
        
        const options = {
            treeType: chosenType,
            trunkHeight: 50 + Math.random() * 70
        };
        if (chosenType === 'cactus') {
            options.cactusSize = ['small', 'medium', 'large'][Math.floor(Math.random() * 3)];
        }

        sceneryItems.push(new Scenery(currentX, 'tree', options));
        currentX += treeWidth + spacing;
    }
}

// Definição de Biomas
const BIOME_TYPES = {
    FOREST: 'forest',
    VILLAGE: 'village',
    PLAINS: 'plains',
    DEEP_FOREST: 'deep_forest',
    APPLE_ORCHARD: 'apple_orchard',
    DESERT: 'desert',
    ICE: 'ice'
};

const BIOME_VISUALS = {
    forest: { ground: '#2E7D32', mountain: '#1B3022' },
    village: { ground: '#2E7D32', mountain: '#1B3022' },
    plains: { ground: '#4CAF50', mountain: '#1B3022' },
    deep_forest: { ground: '#1B5E20', mountain: '#0A1A0F' },
    apple_orchard: { ground: '#388E3C', mountain: '#1B3022' },
    desert: { ground: '#EDC9AF', mountain: '#C27E3C' },
    ice: { ground: '#E3F2FD', mountain: '#90CAF9' }
};

function generateNextBiome() {
    const rand = Math.random();
    const startX = lastGeneratedX;
    let biomeWidth = 1000 + Math.random() * 1500;
    let selectedBiome = BIOME_TYPES.FOREST;

    // Lógica de seleção de bioma
    if (rand < 0.15) {
        selectedBiome = BIOME_TYPES.VILLAGE;
    } else if (rand < 0.30) {
        selectedBiome = BIOME_TYPES.PLAINS;
    } else if (rand < 0.45) {
        selectedBiome = BIOME_TYPES.DEEP_FOREST;
    } else if (rand < 0.60) {
        selectedBiome = BIOME_TYPES.APPLE_ORCHARD;
    } else if (rand < 0.80) {
        selectedBiome = BIOME_TYPES.DESERT;
    } else {
        selectedBiome = BIOME_TYPES.ICE;
    }

    switch (selectedBiome) {
        case BIOME_TYPES.VILLAGE:
            // --- BIOMA DE VILA ---
        let villageCurrentX = startX + 200;
        let numHouses = Math.floor(Math.random() * 3) + 2; // 2 a 4 casas

        generateTrees(startX, startX + 150, 0.5, 'bush');
    
        for (let i = 0; i < numHouses; i++) {
            const houseWidth = 240 + Math.random() * 100;
            const isDesert = selectedBiome === BIOME_TYPES.DESERT;
            const hColor = isDesert ? ['#D2B48C', '#C19A6B', '#F4A460'][Math.floor(Math.random()*3)] : [
                '#FFF9C4', '#FFF176', '#E1BEE7', '#CE93D8', '#B3E5FC', '#81D4FA', 
                '#FFCDD2', '#EF9A9A', '#F8BBD0', '#F48FB1', '#C8E6C9', '#A5D6A7', 
                '#F5F5F5', '#EEEEEE', '#FFFFFF', '#D7CCC8', '#BCAAA4'
            ][Math.floor(Math.random() * 17)];
            const rColor = isDesert ? ['#8B4513', '#A0522D'][Math.floor(Math.random()*2)] : [
                '#212121', '#5D4037', '#E64A19', '#BF360C', '#795548', '#4E342E'
            ][Math.floor(Math.random() * 6)];
            const dColor = ['#3E2723', '#5D4037', '#795548', '#8D6E63', '#222'][Math.floor(Math.random() * 5)];
            const tType = ['plain', 'wood', 'brick'][Math.floor(Math.random() * 3)];
            
            const house = new Scenery(villageCurrentX, 'house', {
                floors: Math.floor(Math.random() * 2) + 1,
                width: houseWidth,
                color: hColor,
                roofColor: rColor,
                doorColor: dColor,
                textureType: tType,
                brickColor: tType === 'brick' ? 'rgba(0,0,0,0.2)' : null,
                hasChimney: Math.random() > 0.5,
                style: isDesert ? 'desert' : 'default'
            });
            
            sceneryItems.push(house);
            const doorX = Math.floor(villageCurrentX + (houseWidth / 2));
            
            const numNpcs = Math.floor(Math.random() * 2) + 2;
            for (let j = 0; j < numNpcs; j++) {
                npcs.push(new NPC(doorX, doorX));
            }
            
            if (Math.random() > 0.6) {
                const bushType = isDesert ? 'dry_bush' : 'bush';
                sceneryItems.push(new Scenery(villageCurrentX + houseWidth + 30, 'tree', { treeType: bushType, trunkHeight: 30 }));
            }

            villageCurrentX += houseWidth + 80;
        }

        generateTrees(villageCurrentX, villageCurrentX + 200, 0.5, 'bush');
        lastGeneratedX = villageCurrentX + 400;
            break;

        case BIOME_TYPES.PLAINS:
            // --- BIOMA DE PRADARIA (Mais aberto, poucas árvores, muitos animais) ---
            generateTrees(startX, startX + biomeWidth, 0.3, 'bush');
            spawnAnimalsInArea(startX, biomeWidth, 5);
            lastGeneratedX = startX + biomeWidth;
            break;

        case BIOME_TYPES.DEEP_FOREST:
            // --- BIOMA DE FLORESTA DENSA (Muitas árvores pine e mais golems) ---
            generateTrees(startX, startX + biomeWidth, 2.5, 'pine');
            spawnAnimalsInArea(startX, biomeWidth, 2);
            for(let i = 0; i < 3; i++) {
                golems.push(new StoneGolem(startX + Math.random() * biomeWidth));
            }
            lastGeneratedX = startX + biomeWidth;
            break;

        case BIOME_TYPES.APPLE_ORCHARD:
            // --- BIOMA DE POMAR DE MAÇÃS (Árvores redondas com maçãs) ---
            generateTrees(startX, startX + biomeWidth, 1.2, 'round');
            spawnAnimalsInArea(startX, biomeWidth, 3);
            lastGeneratedX = startX + biomeWidth;
            break;

        case BIOME_TYPES.DESERT:
            // --- BIOMA DE DESERTO (Cactus, Arbustos Secos, Pirâmides e Golems) ---
            biomeWidth = 4000 + Math.random() * 4000; // Desertos são muito maiores agora
            generateTrees(startX, startX + biomeWidth, 0.4, 'cactus');
            for(let i=0; i<6; i++) {
                sceneryItems.push(new Scenery(startX + Math.random()*biomeWidth, 'tree', { treeType: 'dry_bush' }));
            }
            
            // --- GERAÇÃO DE CIDADE DO DESERTO ---
            let cityX = startX + 500;
            const numStructures = 4 + Math.floor(Math.random() * 4);
            
            for(let i = 0; i < numStructures; i++) {
                const randType = Math.random();
                let structure;
                let w = 200 + Math.random() * 100;

                if (randType < 0.4) {
                    // Pirâmide
                    w = 450 + Math.random() * 150;
                    structure = new Scenery(cityX, 'pyramid', {
                        width: w, color: '#F4A460', doorColor: '#3E2723'
                    });
                } else {
                    // Casa de Adobe
                    const adobeColors = ['#D2B48C', '#C19A6B', '#F4A460', '#DEB887', '#CD853F'];
                    structure = new Scenery(cityX, 'house', {
                        width: w, floors: Math.floor(Math.random() * 2) + 1, 
                        color: adobeColors[Math.floor(Math.random() * adobeColors.length)], 
                        roofColor: '#8B4513', style: 'desert', doorColor: '#3E2723',
                        hasChimney: Math.random() > 0.7
                    });
                }
                
                sceneryItems.push(structure);

                // Adiciona NPCs às estruturas da cidade
                const doorX = cityX + (w / 2);
                const numNpcs = Math.floor(Math.random() * 2) + 1;
                for (let j = 0; j < numNpcs; j++) {
                    npcs.push(new NPC(doorX, doorX));
                }

                cityX += w + 150 + Math.random() * 200;
            }

            // Mais coelhos (comuns no deserto) e mais golems
            for(let i=0; i<6; i++) animals.push(new Animal(startX + Math.random()*biomeWidth, 'rabbit'));
            for(let i=0; i<3; i++) golems.push(new StoneGolem(startX + Math.random()*biomeWidth));

            lastGeneratedX = startX + biomeWidth;
            break;

        case BIOME_TYPES.ICE:
            // --- BIOMA DE GELO ---
            biomeWidth = 2000 + Math.random() * 2000;
            generateTrees(startX, startX + biomeWidth, 1.2, 'pine');
            // Ajusta árvores para serem nevadas
            sceneryItems.forEach(s => {
                if (s.worldX >= startX && s.worldX <= startX + biomeWidth && s.type === 'tree') {
                    s.isSnowy = true;
                    s.foliageColor = '#122612'; // Pinheiro bem escuro
                    s.style = 'ice';
                }
            });

            // Vila de Iglus
            let iglooX = startX + 400;
            for(let i=0; i<3; i++) {
                const w = 240 + Math.random() * 80; // Iglus maiores (mínimo 240px)
                sceneryItems.push(new Scenery(iglooX, 'house', {
                    width: w, style: 'ice', color: '#F0F4F8', doorColor: '#2C3E50'
                }));
                
                const doorX = iglooX + (w/2);
                npcs.push(new NPC(doorX, doorX));
                iglooX += w + 200;
            }

            // Golems de Neve frequentes
            for(let i = 0; i < 4; i++) {
                golems.push(new SnowGolem(startX + Math.random() * biomeWidth));
            }
            
            // Coelhos brancos são comuns aqui
            for(let i = 0; i < 3; i++) {
                const a = new Animal(startX + Math.random() * biomeWidth, 'rabbit');
                a.element.style.setProperty('--animal-color', '#FFFFFF');
                animals.push(a);
            }

            lastGeneratedX = startX + biomeWidth;
            break;

        default:
            // --- BIOMA DE FLORESTA PADRÃO ---
            const forestTypes = ['pine', 'cherry', 'round'];
            const chosenType = forestTypes[Math.floor(Math.random() * forestTypes.length)];
            generateTrees(startX, startX + biomeWidth, 1.5 + Math.random(), chosenType);
            spawnAnimalsInArea(startX, biomeWidth, 2);
            golems.push(new StoneGolem(startX + Math.random() * biomeWidth));
            lastGeneratedX = startX + biomeWidth;
            break;
    }

    biomeRegions.push({ startX: startX, endX: lastGeneratedX, type: selectedBiome });
}

function getCurrentBiome() {
    const camX = scrollOffset + canvas.width / 2;
    const region = biomeRegions.find(r => camX >= r.startX && camX < r.endX);
    return region ? region.type : 'forest';
}

// Função auxiliar para spawn de animais
function spawnAnimalsInArea(startX, width, count) {
    for(let i = 0; i < count; i++) {
        const animalX = startX + Math.random() * width;
        const rand = Math.random();
        let type = 'rabbit';
        if (rand < 0.25) type = 'sheep';
        else if (rand < 0.5) type = 'cow';
        else if (rand < 0.65) type = 'bull';
        animals.push(new Animal(animalX, type));
    }
}

function generateInitialWorld() {
    // Reseta o estado global de geração
    sceneryItems.length = 0;
    npcs.forEach(n => n.element.remove());
    npcs.length = 0;
    golems.forEach(g => g.element.remove());
    golems.length = 0;
    biomeRegions.length = 0;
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
    const currentTime = performance.now();
    const deltaTimeMs = currentTime - lastFrameTime; // Tempo decorrido desde o último frame
    lastFrameTime = currentTime;
    const elapsedTime = currentTime - startTime;

    dayProgress = (dayProgress + (deltaTimeMs * timeScale / dayDuration)) % 1.0;
    
    // --- ATUALIZAÇÃO DE CORES DE BIOMA ---
    const currentBiome = getCurrentBiome();
    const visuals = BIOME_VISUALS[currentBiome] || BIOME_VISUALS.forest;

    currentGroundColor = lerpColor(currentGroundColor, visuals.ground, 0.015);
    currentMountainColor = lerpColor(currentMountainColor, visuals.mountain, 0.015);

    layers[2].color = currentGroundColor;
    layers[0].color = currentMountainColor;
    
    // --- 1. ATUALIZAÇÃO DE ESTADO (LÓGICA) ---

    // --- 1.5 CÁLCULO DA CÂMERA VERTICAL ---
    
    // --- LÓGICA DE CLIMA ---
    const isGreenBiome = [BIOME_TYPES.FOREST, BIOME_TYPES.PLAINS, BIOME_TYPES.DEEP_FOREST, BIOME_TYPES.APPLE_ORCHARD].includes(currentBiome);
    const isIceBiome = currentBiome === BIOME_TYPES.ICE;
    
    // Validação de Bioma: Se o clima atual não pertence ao bioma, começa a dissipar
    if ((weatherType === 'rain' && !isGreenBiome) || (weatherType === 'sandstorm' && currentBiome !== BIOME_TYPES.DESERT) || (weatherType === 'snow' && !isIceBiome)) {
        targetWeatherIntensity = 0;
    }

    if (weatherTimer <= 0) {
        const rand = Math.random();
        if (isGreenBiome && rand < 0.3) {
            weatherType = 'rain';
            targetWeatherIntensity = 1;
        } else if (currentBiome === BIOME_TYPES.DESERT && rand < 0.4) {
            weatherType = 'sandstorm';
            targetWeatherIntensity = 1;
        } else if (isIceBiome && rand < 0.5) {
            weatherType = 'snow';
            targetWeatherIntensity = 1;
        } else {
            weatherType = 'clear';
            targetWeatherIntensity = 0;
        }
        weatherTimer = (30 + Math.random() * 60) * 60; // Duração de 30-90 segundos
    }
    weatherTimer--;

    // Transição suave de intensidade
    if (weatherIntensity < targetWeatherIntensity) weatherIntensity += 0.005;
    if (weatherIntensity > targetWeatherIntensity) weatherIntensity -= 0.005;
    if (weatherIntensity < 0.001 && targetWeatherIntensity === 0) weatherType = 'clear';

    // Lógica de Trovões
    if (weatherType === 'rain' && weatherIntensity > 0.6) {
        if (Math.random() < 0.003) { // Chance de trovão
            thunderFlash = 10 + Math.random() * 20;
        }
    }
    if (thunderFlash > 0) thunderFlash--;

    // Atualizar partículas
    if (weatherType === 'rain') {
        rainParticles.forEach(p => p.update());
    } else if (weatherType === 'sandstorm') {
        sandParticles.forEach(p => p.update());
    } else if (weatherType === 'snow') {
        snowParticles.forEach(p => p.update());
    }

    let targetVScroll = 0;
    const scrollThreshold = canvas.height * 0.45; // Se o player subir acima de 45% da tela, a câmera acompanha
    if (player.pos.y < scrollThreshold) {
        targetVScroll = scrollThreshold - player.pos.y;
    }
    vScrollOffset += (targetVScroll - vScrollOffset) * 0.08; // Suavização do movimento da câmera

    // O Player deve ser o primeiro a atualizar para definir o scrollOffset do frame atual
    player.update();
    if (isMultiplayer && player2) player2.update();

    // --- LÓGICA DE SCROLL SINCRONIZADA ---
    let currentSpeed = keys.shift.pressed ? 9 : 5;
    let canScrollRight = keys.d.pressed;
    let canScrollLeft = keys.a.pressed;

    if (isMultiplayer && player2) {
        // Só avança se AMBOS estiverem indo para a mesma direção
        canScrollRight = keys.d.pressed && keys.arrowright.pressed;
        canScrollLeft = keys.a.pressed && keys.arrowleft.pressed;
    }

    if (canScrollRight && (player.pos.x > canvas.width * 0.7 || (isMultiplayer && player2.pos.x > canvas.width * 0.7))) {
        scrollOffset += currentSpeed;
        player.pos.x -= currentSpeed;
        if (isMultiplayer) player2.pos.x -= currentSpeed;
    } else if (canScrollLeft && scrollOffset > 0 && (player.pos.x < canvas.width * 0.3 || (isMultiplayer && player2.pos.x < canvas.width * 0.3))) {
        scrollOffset -= currentSpeed;
        player.pos.x += currentSpeed;
        if (isMultiplayer) player2.pos.x += currentSpeed;
    }

    // --- GERAÇÃO INFINITA ---
    // Se o player estiver a menos de 2000px do fim do que foi gerado, gera mais um bioma
    if ((player.pos.x + scrollOffset) + canvas.width > lastGeneratedX - 2000) {
        generateNextBiome();
    }

    // Cleanup NPCs (Mortos ou muito longe para performance)
    for (let i = npcs.length - 1; i >= 0; i--) {
        const npc = npcs[i];
        const dist = Math.abs(npc.worldX - (scrollOffset + canvas.width / 2));
        if (npc.isDead || (dist > 3500 && !npc.isInside)) {
            npc.element.remove();
            npcs.splice(i, 1);
        }
    }

    // Cleanup Animais
    for (let i = animals.length - 1; i >= 0; i--) {
        const animal = animals[i];
        const dist = Math.abs(animal.worldX - (scrollOffset + canvas.width / 2));
        if (animal.isDead || dist > 3500) {
            animal.element.remove();
            animals.splice(i, 1);
        } else {
            animal.update();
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
    if ((hours >= 21 || hours < 4) && Math.random() < 0.015 && npcs.filter(n => n.isZombie && !n.isDead).length < 10) {
        const spawnSide = Math.random() > 0.5 ? 1 : -1;
        const spawnX = (player.pos.x + scrollOffset) + (spawnSide * (canvas.width / 2 + 400));
        const zombie = new NPC(spawnX, spawnX, { isZombie: true });
        zombie.behavior = 'aggressive';
        zombie.element.style.setProperty('--color-skin', zombieSkinColors[Math.floor(Math.random() * zombieSkinColors.length)]);
        npcs.push(zombie);
    }

    // Spawn de Bruxa (Mais raro que zumbi, apenas à noite)
    if ((hours >= 20 || hours < 5) && Math.random() < 0.01 && npcs.filter(n => n.isWitch).length < 2) {
        const spawnSide = Math.random() > 0.5 ? 1 : -1;
        const spawnX = (player.pos.x + scrollOffset) + (spawnSide * (canvas.width / 2 + 800));
        const witch = new NPC(spawnX, spawnX, { isWitch: true });
        witch.behavior = 'aggressive';
        witch.isFlying = true;
        npcs.push(witch);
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

    // Camada de Céu Cinza (Nuvens) ANTES da chuva e acima dos astros
    if (weatherType === 'rain' && weatherIntensity > 0) {
        ctx.fillStyle = `rgba(100, 100, 110, ${weatherIntensity * 0.7})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Desenhar estrelas (visíveis apenas quando escurece)
    const starVisibility = Math.max(0, (1 - ambientBrightness) * 2 - 0.5);
    if (starVisibility > 0) {
        stars.forEach(star => star.draw(starVisibility));
    }

    ctx.save();
    ctx.translate(0, vScrollOffset); // Move o mundo do Canvas verticalmente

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

    // Atualizar e desenhar folhas
    for (let i = leafParticles.length - 1; i >= 0; i--) {
        leafParticles[i].update();
        leafParticles[i].draw();
        if (leafParticles[i].life <= 0) leafParticles.splice(i, 1);
    }

    // Atualizar e desenhar estilhaços de gelo
    for (let i = iceParticles.length - 1; i >= 0; i--) {
        iceParticles[i].update();
        iceParticles[i].draw();
        if (iceParticles[i].life <= 0) iceParticles.splice(i, 1);
    }

    // Atualizar e desenhar itens caídos
    for (let i = droppedItems.length - 1; i >= 0; i--) {
        droppedItems[i].update();
        droppedItems[i].draw();
        if (droppedItems[i].collected) droppedItems.splice(i, 1);
    }

    // Atualizar pássaros
    birds.forEach(bird => bird.update());

    ctx.restore(); // Finaliza a tradução vertical para o próximo frame
    
    // 4. Camada de Escuridão do Mundo (Canvas - Overlay de tela cheia)
    ctx.fillStyle = `rgba(0, 0, 50, ${1 - ambientBrightness})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Desenhar Trovão (Clarão)
    if (thunderFlash > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.random() * 0.4 * (thunderFlash/20)})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Desenhar Partículas de Clima (Acima da escuridão e dos personagens)
    if (weatherType === 'rain' && weatherIntensity > 0.2) {
        rainParticles.forEach(p => p.draw());
    } else if (weatherType === 'sandstorm' && weatherIntensity > 0) {
        sandParticles.forEach(p => p.draw());
    } else if (weatherType === 'snow' && weatherIntensity > 0) {
        snowParticles.forEach(p => p.draw());
    }

    // Atualizar e desenhar projéteis (Acima da escuridão para que a magia brilhe)
    for (let i = projectiles.length - 1; i >= 0; i--) {
        projectiles[i].update();
        projectiles[i].draw();
        if (projectiles[i].life <= 0) projectiles.splice(i, 1);
    }

    // --- Efeito de Janelas Brilhantes (Acima da escuridão) ---
    if (ambientBrightness < 0.7) {
        ctx.save();
        ctx.translate(0, vScrollOffset);
        sceneryItems.forEach(item => {
            if (item.type === 'house' || item.type === 'pyramid' || (item.type === 'house' && item.style === 'ice')) {
                const screenX = item.worldX - scrollOffset;
                // Só processa se a casa estiver visível na tela
                if (screenX > -item.width && screenX < canvas.width) {
                    const doorCenterX = item.worldX + item.width / 2;
                    const hasNpcsInside = npcs.some(n => Math.abs(n.homeX - doorCenterX) < 5 && n.isInside && !n.isDead);
                    
                    if (hasNpcsInside || item.type === 'pyramid') {
                        if (item.type === 'house' && item.style !== 'ice') {
                        const floorH = 160;
                        const totalH = floorH * item.floors;
                        const y = (canvas.height - 40) - totalH;
                        
                        ctx.fillStyle = '#FFEB3B';
                        ctx.shadowBlur = 15; // Intensidade do brilho
                        ctx.shadowColor = '#FFEB3B';
                        for (let i = 0; i < item.floors; i++) {
                            const windowY = y + (i * floorH) + 40;
                            ctx.fillRect(screenX + 25, windowY, 35, 35);
                            ctx.fillRect(screenX + item.width - 60, windowY, 35, 35);
                        }
                        } else if (item.style === 'ice') {
                            // Iglu brilha nas janelas se houver alguém
                            ctx.fillStyle = '#FFEB3B';
                            ctx.shadowBlur = 15;
                            ctx.shadowColor = '#FFEB3B';
                            const radius = item.width / 2;
                            ctx.fillRect(screenX + radius - 65, (canvas.height - 40) - 60, 35, 35);
                            ctx.fillRect(screenX + radius + 30, (canvas.height - 40) - 60, 35, 35);
                        } else {
                            // Janelas da Pirâmide brilhando
                            ctx.fillStyle = '#FFEB3B';
                            ctx.shadowBlur = 15;
                            ctx.shadowColor = '#FFEB3B';
                            ctx.fillRect(screenX + item.width*0.3, (canvas.height - 40) - 120, 35, 35);
                            ctx.fillRect(screenX + item.width*0.7 - 35, (canvas.height - 40) - 120, 35, 35);
                        }
                    }
                }
            }
        });
        ctx.restore();
    }

    // 4. Atualizar NPCs (Lógica e DOM)
    npcs.forEach(npc => npc.update(npcs));

    // Atualizar Golems
    for (let i = golems.length - 1; i >= 0; i--) {
        if (golems[i].isDead) {
            golems.splice(i, 1);
        } else {
            golems[i].update();
        }
    }
}

// Controles
window.addEventListener('keydown', (e) => {
    if (gameState !== 'playing' || !e.key) return;
    
    const key = e.key.toLowerCase(); // Normaliza para evitar problemas com Shift/Caps Lock
    if (key === 'd') keys.d.pressed = true;
    if (key === 'a') keys.a.pressed = true;
    if (key === 'w') {
        keys.w.pressed = true;
        // Lógica de Pulo Duplo para Voar
        const now = performance.now();
        const hasBroom = player.inventory.some(slot => slot && slot.type === 'broom');
        if (now - player.lastWPress < 300 && hasBroom) {
            player.isFlying = !player.isFlying;
        }
        player.lastWPress = now;
    }
    if (key === 's') keys.s.pressed = true;
    if (key === 'shift') keys.shift.pressed = true;
    
    if (key === 'arrowleft') keys.arrowleft.pressed = true;
    if (key === 'arrowright') keys.arrowright.pressed = true;
    if (key === 'arrowup') {
        keys.arrowup.pressed = true;
        const now = performance.now();
        if (isMultiplayer && player2) {
            const hasBroom = player2.inventory.some(slot => slot && slot.type === 'broom');
            if (now - player2.lastWPress < 300 && hasBroom) {
                player2.isFlying = !player2.isFlying;
            }
            player2.lastWPress = now;
        }
    }
    if (key === 'arrowdown') keys.arrowdown.pressed = true;
    
    // Jogador 2 ataca com o 0 do teclado numérico (Numpad0)
    if (e.code === 'Numpad0') { if(isMultiplayer && player2) player2.attack(); }
    
    // Jogador 2 abre inventário com o ponto do teclado numérico
    if (e.code === 'NumpadDecimal' && isMultiplayer && player2) toggleInventory(player2);

    if (key === 't') {
        timeScale = (timeScale === 1.0) ? 2.0 : 1.0;
    }
    
    // Atalhos de Inventário
    if (key === 'e') toggleInventory(player);
    if ((key === '1' || e.code === 'Digit1') && isMultiplayer && player2) toggleInventory(player2);
    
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

    if (key === 'arrowleft') keys.arrowleft.pressed = false;
    if (key === 'arrowright') keys.arrowright.pressed = false;
    if (key === 'arrowup') keys.arrowup.pressed = false;
    if (key === 'arrowdown') keys.arrowdown.pressed = false;
});

animate();