export const UV_PROXY_BASE = "https://error404.n43.pw";
export const SCRAMJET_PROXY_BASE = "https://scramjet.n43.pw";
export const DEFAULT_PROXY_BASE = UV_PROXY_BASE;

export function getProxyBase() {
    const saved = localStorage.getItem('proxy_base');
    return saved || DEFAULT_PROXY_BASE;
}

export function getProxyType(baseUrl: string = getProxyBase()) {
    return baseUrl.includes('scramjet') ? 'scramjet' : 'uv';
}

function getProxiedUrl(targetUrl: string): string {
    if (!targetUrl) return "";

    const baseUrl = getProxyBase();
    const cleanTarget = targetUrl.toString();

    if (getProxyType(baseUrl) === 'scramjet') {
        return `${baseUrl}/?q=${encodeURIComponent(cleanTarget)}`;
    }

    const encoded = cleanTarget
        .split('')
        .map((char, ind) => (ind % 2 ? String.fromCharCode(char.charCodeAt(0) ^ 2) : char))
        .join('');

    return `${baseUrl}/service/${encodeURIComponent(encoded)}`;
}

export function getDisplayImage(game: { id: string, title: string, image: string }): string {
    const isFanmade = localStorage.getItem('fanmade_svg_images') === 'true' || localStorage.getItem('performance_preset') === 'low';
    if (isFanmade) {
        const encodedSvg = encodeURIComponent(`
            <svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
                <defs>
                    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="#10b981"/>
                        <stop offset="100%" stop-color="#047857"/>
                    </linearGradient>
                </defs>
                <rect width="200" height="200" rx="24" fill="url(#g)"/>
                <text x="100" y="100" font-family="system-ui, sans-serif" font-weight="bold" font-size="24" fill="#ffffff" text-anchor="middle" dominant-baseline="central">${game.title.substring(0, 12)}</text>
            </svg>
        `);
        return `data:image/svg+xml;utf8,${encodedSvg}`;
    }
    return game.image;
}

export const ALL_GAMES = [
  {
    "id": "app-local-share",
    "title": "Local Share",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/80/6d/cd/806dcd40-c7e4-2484-ec6f-928e3ee98522/drive_2026_ios-0-0-1x_U007epad-0-0-0-1-0-0-sRGB-0-0-85-220.png/512x512bb.jpg",
    "type": "app"
  },
  {
    "id": "app-classroom",
    "title": "Google Classroom",
    "image": "https://upload.wikimedia.org/wikipedia/commons/5/59/Google_Classroom_Logo.png",
    "type": "app"
  },
  {
    "id": "app-fake-update",
    "title": "System Update",
    "image": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Gear/3D/gear_3d.png",
    "type": "app"
  },
  {
    "id": "win-music",
    "title": "Win Music",
    "image": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Musical%20notes/3D/musical_notes_3d.png",
    "type": "app",
    "file": "Apps/Win Music.html"
  },
  {
    "id": "win-flix",
    "title": "WinFlix",
    "image": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Clapper%20board/3D/clapper_board_3d.png",
    "type": "app",
    "file": "Apps/WinFlix.html"
  },
  {
    "id": "1v1 LOL",
    "title": "1v1 LOL",
    "image": "https://imgs.crazygames.com/games/1v1-lol/cover-1585728351086.png",
    "type": "game",
    "file": "Games/1v1 LOL.html"
  },
  {
    "id": "Backrooms",
    "title": "Backrooms",
    "image": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1111210/header.jpg",
    "type": "game",
    "file": "Games/Backrooms.html"
  },
  {
    "id": "Bendy and the Ink Machine",
    "title": "Bendy and the Ink Machine",
    "image": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/622650/header.jpg",
    "type": "game",
    "file": "Games/Bendy and the Ink Machine.html"
  },
  {
    "id": "DoodleJump",
    "title": "DoodleJump",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/62/19/49/6219496e-5abe-a9f3-ea1a-19b3fe8371f2/AppIcon-1x_U007emarketing-0-7-0-85-220-0.png/512x512bb.jpg",
    "type": "game",
    "file": "Games/DoodleJump.html"
  },
  {
    "id": "DriftHunters",
    "title": "DriftHunters",
    "image": "https://imgs.crazygames.com/games/drift-hunters/cover-1656950639575.png",
    "type": "game",
    "file": "Games/DriftHunters.html"
  },
  {
    "id": "Driving Simulator",
    "title": "Driving Simulator",
    "image": "https://1games.io/data/image/game/slow-roads/slow-roads.png",
    "type": "game",
    "file": "Games/Driving Simulator.html"
  },
  {
    "id": "Eaglercraft",
    "title": "Eaglercraft",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/3a/e8/95/3ae8956b-169c-e9c8-97da-7f87c889d8be/AppIcon-0-0-1x_U007emarketing-0-10-0-85-220.png/512x512bb.jpg",
    "type": "game",
    "file": "Games/Eaglercraft.html"
  },
  {
    "id": "Escape Road 2",
    "title": "Escape Road 2",
    "image": "https://imgs.crazygames.com/escape-road-2_16x9/20251121100621/escape-road-2_16x9-cover",
    "type": "game",
    "file": "Games/Escape Road 2.html"
  },
  {
    "id": "Escape Road",
    "title": "Escape Road",
    "image": "https://1games.io/data/image/game/escape-road/1024-x-768.png",
    "type": "game",
    "file": "Games/Escape Road.html"
  },
  {
    "id": "Five Nights at Epstein's",
    "title": "Five Nights at Epstein's",
    "image": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/319510/header.jpg",
    "type": "game",
    "file": "Games/Five Nights at Epstein's.html"
  },
  {
    "id": "FridayNightFunk",
    "title": "FridayNightFunk",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/0e/b2/21/0eb22146-f8be-720c-bd84-714cb2f3d410/AppIcon-0-0-1x_U007emarketing-0-11-0-P3-85-220.png/512x512bb.jpg",
    "type": "game",
    "file": "Games/FridayNightFunk.html"
  },
  {
    "id": "GTA-Vice",
    "title": "GTA-Vice",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple113/v4/57/01/fd/5701fd72-a6a2-35db-0710-30a0fb014cc6/AppIcon-0-1x_U007emarketing-85-220-4.png/512x512bb.jpg",
    "type": "game",
    "file": "Games/GTA-Vice.html"
  },
  {
    "id": "Geo-Dash",
    "title": "Geo-Dash",
    "image": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/322170/header.jpg",
    "type": "game",
    "file": "Games/Geo-Dash.html"
  },
  {
    "id": "Grand Theft Auto 3",
    "title": "Grand Theft Auto 3",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple123/v4/b8/c3/a1/b8c3a11d-c7cc-d9a6-7120-880c3ad4412f/AppIcon-0-1x_U007emarketing-85-220-4.png/512x512bb.jpg",
    "type": "game",
    "file": "Games/Grand Theft Auto 3.html"
  },
  {
    "id": "Granny",
    "title": "Granny",
    "image": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/962400/header.jpg",
    "type": "game",
    "file": "Games/Granny.html"
  },
  {
    "id": "HypperSand",
    "title": "HypperSand",
    "image": "https://play-lh.googleusercontent.com/13YYLwkWkrj9_5ckOnVKzDzbiNzMP46tEEJ9tf_GrRYraV6eu_Qj2m0anrXFN0ppU9_9Q_IfshQix-0WxThj=w526-h296-rw",
    "type": "game",
    "file": "Games/HypperSand.html"
  },
  {
    "id": "Kindergarten",
    "title": "Kindergarten",
    "image": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/589590/header.jpg",
    "type": "game",
    "file": "Games/Kindergarten.html"
  },
  {
    "id": "ParkingGTV",
    "title": "ParkingGTV",
    "image": "https://img.poki-cdn.com/cdn-cgi/image/q=78,scq=50,width=314,height=314,fit=cover,f=auto/65ae9fd0-838b-4c1d-a0f6-59b513084d1b/parking-fury-3d-logo.png",
    "type": "game",
    "file": "Games/ParkingGTV.html"
  },
  {
    "id": "PixelFruit",
    "title": "PixelFruit",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/ca/85/50/ca8550b7-0b2e-0494-8f3a-183058022150/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
    "type": "game",
    "file": "Games/PixelFruit.html"
  },
  {
    "id": "Ragdoll Hit",
    "title": "Ragdoll Hit",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/e9/29/68/e929680a-94c0-a627-6e1c-8941e3024802/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
    "type": "game",
    "file": "Games/Ragdoll Hit.html"
  },
  {
    "id": "roblox",
    "title": "Roblox",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/f8/aa/f5/f8aaf5f9-fd74-689d-2173-95fb48511191/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/512x512bb.jpg",
    "type": "game",
    "file": "https://nowgg.fun/apps/a/19900/b.html"
  },
  {
    "id": "RobloxOLD",
    "title": "RobloxOLD",
    "image": "https://upload.wikimedia.org/wikipedia/commons/3/3a/Roblox_player_icon_black.svg",
    "type": "game",
    "file": "Games/RobloxOLD.html"
  },
  {
    "id": "Rocket League",
    "title": "Rocket League",
    "image": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/252950/header.jpg",
    "type": "game",
    "file": "Games/Rocket League.html"
  },
  {
    "id": "Solar Smash",
    "title": "Solar Smash",
    "image": "https://imgs.crazygames.com/solar-smash_16x9/20250724030807/solar-smash_16x9-cover",
    "type": "game",
    "file": "Games/Solar Smash.html"
  },
  {
    "id": "Steal a Brainrot",
    "title": "Steal a Brainrot",
    "image": "https://imgs.crazygames.com/steal-brainrot-online_16x9/20251117095739/steal-brainrot-online_16x9-cover",
    "type": "game",
    "file": "Games/Steal a Brainrot.html"
  },
  {
    "id": "Totally Accurate Battle Simulator (TABS)",
    "title": "Totally Accurate Battle Simulator (TABS)",
    "image": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/508440/header.jpg",
    "type": "game",
    "file": "Games/Totally Accurate Battle Simulator (TABS).html"
  },
  {
    "id": "aceattorney",
    "title": "aceattorney",
    "image": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/787480/header.jpg",
    "type": "game",
    "file": "Games/aceattorney.html"
  },
  {
    "id": "bitlife",
    "title": "bitlife",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/22/da/21/22da21df-52b3-1b6c-d0eb-7146105f9705/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
    "type": "game",
    "file": "Games/bitlife.html"
  },
  {
    "id": "effing zombies",
    "title": "effing zombies",
    "image": "https://kbhgames.com/wp-content/uploads/2026/11/effing-zombies-thumb-1.webp",
    "type": "game",
    "file": "Games/effing zombies.html"
  },
  {
    "id": "football-bros",
    "title": "football-bros",
    "image": "https://1games.io/data/image/game/football-bros/football-bros.png",
    "type": "game",
    "file": "Games/football-bros.html"
  },
  {
    "id": "granny2",
    "title": "granny2",
    "image": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1205040/header.jpg",
    "type": "game",
    "file": "Games/granny2.html"
  },
  {
    "id": "granny3",
    "title": "granny3",
    "image": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1707550/header.jpg",
    "type": "game",
    "file": "Games/granny3.html"
  },
  {
    "id": "miside",
    "title": "miside",
    "image": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2527500/header.jpg",
    "type": "game",
    "file": "Games/miside.html"
  },
  {
    "id": "not-my-neigh",
    "title": "not-my-neigh",
    "image": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3431040/header.jpg",
    "type": "game",
    "file": "Games/not-my-neigh.html"
  },
  {
    "id": "parkingfury",
    "title": "parkingfury",
    "image": "https://imgs.crazygames.com/parking-fury-3d-beach-city_16x9/20240917015035/parking-fury-3d-beach-city_16x9-cover",
    "type": "game",
    "file": "Games/parkingfury.html"
  },
  {
    "id": "smash carts",
    "title": "smash carts",
    "image": "https://imgs.crazygames.com/smash-karts_16x9/20261210160613/smash-karts_16x9-cover.png",
    "type": "game",
    "file": "Games/smash carts.html"
  },
  {
    "id": "undertaleyellow",
    "title": "undertaleyellow",
    "image": "https://static.wikia.nocookie.net/undertaleyellow/images/6/60/Undertale_Yellow_artwork_Game_Jolt.png/revision/latest/scale-to-width-down/375?cb=20231203220943",
    "type": "game",
    "file": "Games/undertaleyellow.html"
  },
  {
    "id": "Amaze",
    "title": "Amaze",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/7b/1d/00/7b1d0003-79ec-4973-7d94-84da62a2cac9/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
    "type": "game",
    "file": "Games/Amaze.html"
  },
  {
    "id": "Angry Birds",
    "title": "Angry Birds",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/4c/86/b7/4c86b75c-b454-06fd-c854-1517ddfac1c7/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
    "type": "game",
    "file": "Games/Angry Birds.html"
  },
  {
    "id": "Aquapark.io",
    "title": "Aquapark.io",
    "image": "https://imgs.crazygames.com/aquapark-io-yky_16x9/20261201094921/aquapark-io-yky_16x9-cover.png",
    "type": "game",
    "file": "Games/Aquapark.io.html"
  },
  {
    "id": "Basket Battle",
    "title": "Basket Battle",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/6b/3c/a6/6b3ca6eb-c4aa-4d24-5c76-d1212cf9cc61/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
    "type": "game",
    "file": "Games/Basket Battle.html"
  },
  {
    "id": "BitLife-Remastered",
    "title": "BitLife (Remastered)",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/22/da/21/22da21df-52b3-1b6c-d0eb-7146105f9705/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
    "type": "game",
    "file": "Games/BitLife.html"
  },
  {
    "id": "Bowmasters",
    "title": "Bowmasters",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/5b/31/c7/5b31c772-4b35-4e3b-a8da-fb8a38153a83/AppIcon-1x_U007emarketing-0-8-0-85-220-0.png/512x512bb.jpg",
    "type": "game",
    "file": "Games/Bowmasters.html"
  },
  {
    "id": "Brawl Simulator 3D",
    "title": "Brawl Simulator 3D",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/a9/d5/b9/a9d5b9d4-4f5f-a5c1-b501-8e33022ceae5/AppIcon-0-0-1x_U007epad-0-1-85-220.png/512x512bb.jpg",
    "type": "game",
    "file": "Games/Brawl Simulator 3D.html"
  },
  {
    "id": "Build a Big Army",
    "title": "Build a Big Army",
    "image": "https://imgs2.dab3games.com/build-a-big-army-ft1036.png",
    "type": "game",
    "file": "Games/Build a Big Army.html"
  },
  {
    "id": "BuildNow.gg",
    "title": "BuildNow.gg",
    "image": "https://imgs.crazygames.com/buildnow-gg_16x9/20251229084241/buildnow-gg_16x9-cover",
    "type": "game",
    "file": "Games/BuildNow.gg.html"
  },
  {
    "id": "FNF-Sonic-EXE",
    "title": "FNF Vs. Sonic.EXE",
    "image": "https://images.gamebanana.com/img/ss/mods/619f0a9e5d728.jpg",
    "type": "game",
    "file": "Games/FNF Vs. Sonic.EXE 3.0_4.0.html"
  },
  {
    "id": "FNF-vs-Carol-V2",
    "title": "FNF vs Carol V2",
    "image": "https://images.gamebanana.com/img/ss/mods/610eece0b3a97.jpg",
    "type": "game",
    "file": "Games/Friday Night Funkin vs Carol V2.html"
  },
  {
    "id": "FNF-vs-Shaggy",
    "title": "FNF vs Shaggy",
    "image": "https://images.gamebanana.com/img/ss/mods/61145c80ce953.jpg",
    "type": "game",
    "file": "Games/Friday Night Funkin vs Shaggy.html"
  },
  {
    "id": "FNF-vs-Sunday-Remastered",
    "title": "FNF vs Sunday Remastered",
    "image": "https://images.gamebanana.com/img/ss/mods/60e15d4d6e5de.jpg",
    "type": "game",
    "file": "Games/Friday Night Funkin vs Sunday Remastered HD.html"
  },
  {
    "id": "Harvest.io",
    "title": "Harvest.io",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/a2/b7/0f/a2b70ff3-859a-75df-e522-11e773186806/AppIcon-1x_U007emarketing-0-8-0-85-220-0.png/512x512bb.jpg",
    "type": "game",
    "file": "Games/Harvest.io.html"
  },
  {
    "id": "Hypper Sandbox 3D",
    "title": "Hypper Sandbox 3D",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/db/31/f4/db31f453-5ab6-11ee-033c-a576889252ce/AppIcon-0-0-1x_U007emarketing-0-5-85-220.png/512x512bb.jpg",
    "type": "game",
    "file": "Games/Hypper Sandbox.html"
  },
  {
    "id": "Idle Lumber Inc",
    "title": "Idle Lumber Inc",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/4f/b9/73/4fb9736b-6309-4032-5d2f-ca455a8b1fc2/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
    "type": "game",
    "file": "Games/Idle Lumber Inc.html"
  },
  {
    "id": "Idle Mining Empire",
    "title": "Idle Mining Empire",
    "image": "https://imgs.crazygames.com/games/idle-mining-empire/cover-1630429766619.png",
    "type": "game",
    "file": "Games/Idle Mining Empire.html"
  },
  {
    "id": "Minecraft-Pocket-Edition",
    "title": "Minecraft Pocket Edition",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/d8/d4/47/d8d44787-ee71-3c98-ac91-a44b5a0f11e1/AppIcon-edu-0-0-1x_U007emarketing-0-4-85-220.png/512x512bb.jpg",
    "type": "game",
    "file": "Games/Minecraft Pocket Edition.html"
  },
  {
    "id": "Moto-X3M",
    "title": "Moto X3M",
    "image": "https://imgs.crazygames.com/games/moto-x3m/cover_16x9-1700625476572.png",
    "type": "game",
    "file": "Games/Moto X3M.html"
  },
  {
    "id": "Ragdoll-Archers",
    "title": "Ragdoll Archers",
    "image": "https://imgs.crazygames.com/ragdoll-archers_16x9/20250926080758/ragdoll-archers_16x9-cover",
    "type": "game",
    "file": "Games/Ragdoll Archers.html"
  },
  {
    "id": "Retro-Bowl-Classic",
    "title": "Retro Bowl Original",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/e2/a5/8e/e2a58ea3-f7bf-d2ef-1da0-7249b18b5af9/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
    "type": "game",
    "file": "Games/Retro Bowl.html"
  },
  {
    "id": "Roblox-Offline",
    "title": "Roblox (App)",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/f8/aa/f5/f8aaf5f9-fd74-689d-2173-95fb48511191/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/512x512bb.jpg",
    "type": "game",
    "file": "Games/Roblox.html"
  },
  {
    "id": "tiktok",
    "title": "TikTok",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/7e/8b/cb/7e8bcba5-8ac4-49f1-9935-652ef16899e1/TikTok_AppIcon26-0-0-1x_U007epad-0-1-0-85-220.png/512x512bb.jpg",
    "type": "app",
    "file": getProxiedUrl("https://www.tiktok.com/")
  },
  {
    "id": "Chrome",
    "title": "Chrome",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/5e/76/4e/5e764e10-747b-7e2f-009c-15d2e7d5c3f1/AppIcon-0-0-1x_U007epad-0-0-0-1-0-0-sRGB-85-220.png/512x512bb.jpg",
    "type": "app",
    "file": "https://error404.n43.pw/"
  },
  {
    "id": "Notepad",
    "title": "Notepad",
    "image": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Memo/3D/memo_3d.png",
    "type": "app",
    "file": "Apps/Notepad.html"
  },
  {
    "id": "My Documents",
    "title": "My Documents",
    "image": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/File%20folder/3D/file_folder_3d.png",
    "type": "app",
    "file": "Apps/MyDocuments.html"
  },
  {
    "id": "aniwaves",
    "title": "Aniwaves",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/7d/cf/52/7dcf52ee-e777-79eb-e5ba-e2cf6bffcc61/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/512x512bb.jpg",
    "type": "app",
    "file": getProxiedUrl("https://aniwaves.ru/")
  },
  {
    "id": "gemini",
    "title": "Google Gemini",
    "image": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/89/75/58/8975586a-b562-d4bd-f875-1f5da6b7f6cb/AppIcon-0-0-1x_U007epad-0-0-0-1-0-0-0-0-85-220.png/512x512bb.jpg",
    "type": "app",
    "file": getProxiedUrl("https://gemini.google.com/")
  }
];
