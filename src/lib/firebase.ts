import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, User } from "firebase/auth";
import { getFirestore, doc, setDoc, getDoc, getDocs, collection, query, where, orderBy, limit, onSnapshot, updateDoc, deleteDoc, getDocFromServer } from "firebase/firestore";
import { UserProfile, MultiplayerMatch, LeaderboardEntry, Friend } from "../types";
import firebaseConfig from "../../firebase-applet-config.json";

// Dynamic check for firebase-applet-config
let firebaseAvailable = false;
let app: any = null;
let authInstance: any = null;
let firestoreInstance: any = null;

// Try to load state or setup local simulated database
const LOCAL_PROFILE_KEY = "flag_quest_local_profile";
const LOCAL_PEERS_KEY = "flag_quest_peers";
const LOCAL_LEADERBOARD_KEY = "flag_quest_leaderboard";

// Broadcaster for multi-tab synced gameplay without external firebase
const matchChannel = typeof window !== "undefined" ? new BroadcastChannel("flag_quest_head_to_head") : null;

// Generate unique local ID if needed
const getLocalUid = () => {
  let uid = localStorage.getItem("flag_quest_local_uid");
  if (!uid) {
    uid = "local_usr_" + Math.random().toString(36).substring(2, 9);
    localStorage.setItem("flag_quest_local_uid", uid);
  }
  return uid;
};

// Seed initial leaderboard if empty
const getInitialLeaderboard = (): LeaderboardEntry[] => {
  return [
    { uid: "bot_duo_1", displayName: "Duo Owl 🦉", avatarUrl: "https://images.unsplash.com/photo-1544390150-1849703b7571?w=100&h=100&fit=crop", xp: 4500, level: 8, badgeCount: 4 },
    { uid: "bot_geo_2", displayName: "GeoSherlock 🧭", avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop", xp: 3200, level: 6, badgeCount: 3 },
    { uid: "bot_flag_3", displayName: "FlagMaster 🎌", avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop", xp: 2150, level: 4, badgeCount: 2 },
    { uid: "bot_atlas_4", displayName: "AtlasExplorer 🌍", avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop", xp: 1200, level: 3, badgeCount: 1 }
  ];
};

// Seed default friends list
const getInitialFriends = (): Friend[] => {
  return [
    { uid: "bot_duo_1", displayName: "Duo Owl 🦉", avatarUrl: "https://images.unsplash.com/photo-1544390150-1849703b7571?w=100&h=100&fit=crop", streak: 12, xp: 4500, isOnline: true },
    { uid: "bot_geo_2", displayName: "GeoSherlock 🧭", avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop", streak: 5, xp: 3200, isOnline: false },
    { uid: "bot_flag_3", displayName: "FlagMaster 🎌", avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop", streak: 3, xp: 2150, isOnline: true }
  ];
};

// High-res avatar list for gamified feeling
export const AVATARS = [
  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&h=120&fit=crop", // Boy Smile
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&h=120&fit=crop", // Girl Smile 1
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&h=120&fit=crop", // Man Beard
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop", // Woman Elegant
  "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=120&h=120&fit=crop", // Boy Casual
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&h=120&fit=crop"  // Girl Laughing
];

// Load standard configuration statically from firebase-applet-config.json
try {
  if (firebaseConfig && firebaseConfig.apiKey) {
    if (getApps().length === 0) {
      app = initializeApp(firebaseConfig);
    } else {
      app = getApp();
    }
    authInstance = getAuth(app);
    firestoreInstance = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    firebaseAvailable = true;
    console.log("🔥 Connected to Firebase successfully via applet config!");

    // Validate Connection to Firestore (Critical skill pattern)
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(firestoreInstance, "test", "connection"));
      } catch (error) {
        if (error instanceof Error && error.message.includes("the client is offline")) {
          console.error("Please check your Firebase configuration.");
        }
      }
    };
    testConnection();
  }
} catch (e) {
  console.log("ℹ️ Failed to initialize Firebase via applet config:", e);
}

export const isFirebaseActive = () => firebaseAvailable;
export const auth = authInstance;
export const db = firestoreInstance;

// Google login/logout helper services
export const signInWithGoogle = async (): Promise<User | null> => {
  if (!firebaseAvailable || !authInstance) return null;
  const provider = new GoogleAuthProvider();
  try {
    const result = await signInWithPopup(authInstance, provider);
    return result.user;
  } catch (error) {
    console.error("Google Authentication error:", error);
    return null;
  }
};

export const logoutUser = async (): Promise<void> => {
  if (!firebaseAvailable || !authInstance) return;
  await signOut(authInstance);
};

export const listenToAuthChanges = (callback: (user: User | null) => void) => {
  if (!firebaseAvailable || !authInstance) {
    // If not active, trigger callback with null instantly to operate locally
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(authInstance, callback);
};

// ERROR HANDLER defined rigidly per guidelines
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: authInstance?.currentUser?.uid,
      email: authInstance?.currentUser?.email,
      emailVerified: authInstance?.currentUser?.emailVerified,
      isAnonymous: authInstance?.currentUser?.isAnonymous,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// PROFILE AND STATS UTILITIES
export const loadUserProfile = async (uid: string): Promise<UserProfile> => {
  if (firebaseAvailable && db && authInstance?.currentUser) {
    try {
      const docRef = doc(db, "users", uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data() as UserProfile;
        if (!data.matchHistory) data.matchHistory = [];
        return data;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    }
  }

  // Local/Offline Fallback
  const cached = localStorage.getItem(`${LOCAL_PROFILE_KEY}_${uid}`);
  if (cached) {
    const data = JSON.parse(cached);
    if (!data.matchHistory) data.matchHistory = [];
    return data;
  }

  // Create a brand new beautiful profile
  const newProfile: UserProfile = {
    uid,
    displayName: uid.startsWith("local_") ? "Explorer " + uid.substring(10) : "Adventurer",
    avatarUrl: AVATARS[Math.floor(Math.random() * AVATARS.length)],
    level: 1,
    xp: 0,
    streak: 1,
    lastPlayedDate: new Date().toISOString().substring(0, 10),
    badges: [],
    quizHighScore: 0,
    coins: 100,
    gamesPlayed: 0,
    correctGuesses: 0,
    matchHistory: []
  };
  await saveUserProfile(newProfile);
  return newProfile;
};

export const saveUserProfile = async (profile: UserProfile): Promise<void> => {
  if (firebaseAvailable && db && authInstance?.currentUser && profile.uid === authInstance.currentUser.uid) {
    try {
      await setDoc(doc(db, "users", profile.uid), profile);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${profile.uid}`);
    }
  }
  localStorage.setItem(`${LOCAL_PROFILE_KEY}_${profile.uid}`, JSON.stringify(profile));

  // Sync to local mock leaderboard
  let leaders = getLocalLeaderboard();
  const index = leaders.findIndex(l => l.uid === profile.uid);
  const entry: LeaderboardEntry = {
    uid: profile.uid,
    displayName: profile.displayName,
    avatarUrl: profile.avatarUrl,
    xp: profile.xp,
    level: profile.level,
    badgeCount: profile.badges.length
  };
  if (index >= 0) {
    leaders[index] = entry;
  } else {
    leaders.push(entry);
  }
  localStorage.setItem(LOCAL_LEADERBOARD_KEY, JSON.stringify(leaders));
};

// FRIENDS MANAGER
export const loadFriends = async (userId: string): Promise<Friend[]> => {
  // In our simple relational model, friends are stored locally or synced with Firebase mock.
  const cached = localStorage.getItem(`flag_quest_friends_${userId}`);
  if (cached) {
    return JSON.parse(cached);
  }
  const defaults = getInitialFriends();
  localStorage.setItem(`flag_quest_friends_${userId}`, JSON.stringify(defaults));
  return defaults;
};

export const addFriendLocally = async (userId: string, targetName: string): Promise<Friend> => {
  const friends = await loadFriends(userId);
  const newFriend: Friend = {
    uid: "fr_" + Math.random().toString(36).substring(2, 9),
    displayName: targetName,
    avatarUrl: AVATARS[Math.floor(Math.random() * AVATARS.length)],
    streak: Math.floor(Math.random() * 5) + 1,
    xp: Math.floor(Math.random() * 1000) + 100,
    isOnline: Math.random() > 0.3
  };
  friends.push(newFriend);
  localStorage.setItem(`flag_quest_friends_${userId}`, JSON.stringify(friends));

  // Add them to leaderboard too
  const leaders = getLocalLeaderboard();
  leaders.push({
    uid: newFriend.uid,
    displayName: newFriend.displayName,
    avatarUrl: newFriend.avatarUrl,
    xp: newFriend.xp,
    level: Math.max(1, Math.floor(newFriend.xp / 500)),
    badgeCount: Math.floor(Math.random() * 3)
  });
  localStorage.setItem(LOCAL_LEADERBOARD_KEY, JSON.stringify(leaders));

  return newFriend;
};

// LEADERBOARD MANAGER
export const getLocalLeaderboard = (): LeaderboardEntry[] => {
  const cached = localStorage.getItem(LOCAL_LEADERBOARD_KEY);
  if (cached) {
    const list: LeaderboardEntry[] = JSON.parse(cached);
    return list.sort((a, b) => b.xp - a.xp);
  }
  const seeded = getInitialLeaderboard();
  localStorage.setItem(LOCAL_LEADERBOARD_KEY, JSON.stringify(seeded));
  return seeded;
};

export const fetchGlobalLeaderboard = async (): Promise<LeaderboardEntry[]> => {
  if (firebaseAvailable && db && authInstance?.currentUser) {
    try {
      const q = query(collection(db, "users"), orderBy("xp", "desc"), limit(25));
      const snapshot = await getDocs(q);
      const results: LeaderboardEntry[] = [];
      snapshot.forEach(docSnap => {
        const d = docSnap.data() as UserProfile;
        results.push({
          uid: d.uid,
          displayName: d.displayName,
          avatarUrl: d.avatarUrl,
          xp: d.xp,
          level: d.level,
          badgeCount: d.badges?.length || 0
        });
      });
      if (results.length > 0) return results;
    } catch (error) {
      console.warn("Could not retrieve online leaderboard, using local state instead.");
    }
  }
  return getLocalLeaderboard();
};

// REAL-TIME MULTIPLAYER CONTROLLER
// Broadcaster notifications for local match syncing
const localMatchStore: { [id: string]: MultiplayerMatch } = {};

export const pushLocalMatchUpdate = (match: MultiplayerMatch) => {
  localMatchStore[match.id] = match;
  localStorage.setItem(`flag_quest_match_${match.id}`, JSON.stringify(match));
  if (matchChannel) {
    matchChannel.postMessage({ type: "MATCH_UPDATE", match });
  }
};

export const hostMultiplayerLobby = async (hostProfile: UserProfile): Promise<string> => {
  const matchId = "match_" + Math.random().toString(36).substring(2, 9);
  const newMatch: MultiplayerMatch = {
    id: matchId,
    hostId: hostProfile.uid,
    hostName: hostProfile.displayName,
    hostAvatar: hostProfile.avatarUrl,
    status: "waiting",
    currentTurn: "host",
    currentCountryCode: "",
    currentOptionsList: [],
    turnDeadline: 0,
    hostLives: 3,
    guestLives: 3,
    hostScore: 0,
    guestScore: 0,
    roundNumber: 1,
    lastActionMessage: `${hostProfile.displayName} hosted the match and is waiting for an opponent!`
  };

  if (firebaseAvailable && db && authInstance?.currentUser) {
    try {
      await setDoc(doc(db, "matches", matchId), newMatch);
    } catch (e) {
      console.warn("Failed to host match in cloud. Using local engine.");
    }
  }

  pushLocalMatchUpdate(newMatch);
  return matchId;
};

export const joinMultiplayerMatch = async (matchId: string, guestProfile: UserProfile): Promise<MultiplayerMatch> => {
  let match: MultiplayerMatch | null = null;

  if (firebaseAvailable && db && authInstance?.currentUser) {
    try {
      const docRef = doc(db, "matches", matchId);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        match = snap.data() as MultiplayerMatch;
      }
    } catch (e) {
      console.error(e);
    }
  }

  if (!match) {
    const cached = localStorage.getItem(`flag_quest_match_${matchId}`);
    if (cached) {
      match = JSON.parse(cached);
    }
  }

  if (!match) {
    throw new Error("Match not found!");
  }

  if (match.status !== "waiting") {
    return match; // Already filled
  }

  match.guestId = guestProfile.uid;
  match.guestName = guestProfile.displayName;
  match.guestAvatar = guestProfile.avatarUrl;
  match.status = "active";
  match.lastActionMessage = `${guestProfile.displayName} joined the chamber! Let the intense duel begin!`;

  if (firebaseAvailable && db && authInstance?.currentUser) {
    try {
      await setDoc(doc(db, "matches", matchId), match);
    } catch (e) {
      console.error(e);
    }
  }

  pushLocalMatchUpdate(match);
  return match;
};

export const makeMultiplayerOpponentBot = (match: MultiplayerMatch, botName = "GeoDuo Bot") => {
  // Creates an instant AI practicing player within 3 seconds when waiting in practice
  const updated: MultiplayerMatch = {
    ...match,
    guestId: "bot_duo_1",
    guestName: botName,
    guestAvatar: "https://images.unsplash.com/photo-1544390150-1849703b7571?w=100&h=100&fit=crop",
    status: "active",
    lastActionMessage: "Duo Owl joined the duel! Prepare yourself!"
  };
  pushLocalMatchUpdate(updated);
};

export const listenToMatchRealtime = (matchId: string, callback: (match: MultiplayerMatch) => void): (() => void) => {
  let unsubFirestore = () => {};

  if (firebaseAvailable && db && authInstance?.currentUser) {
    unsubFirestore = onSnapshot(doc(db, "matches", matchId), (snap) => {
      if (snap.exists()) {
        callback(snap.data() as MultiplayerMatch);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `matches/${matchId}`);
    });
  }

  // Always listen via local BroadcastChannel for snappy responsive testing
  const onBCOpt = (evt: MessageEvent) => {
    if (evt.data && evt.data.type === "MATCH_UPDATE" && evt.data.match.id === matchId) {
      callback(evt.data.match);
    }
  };

  if (matchChannel) {
    matchChannel.addEventListener("message", onBCOpt);
  }

  return () => {
    unsubFirestore();
    if (matchChannel) {
      matchChannel.removeEventListener("message", onBCOpt);
    }
  };
};

export const postMatchStateUpdate = async (match: MultiplayerMatch): Promise<void> => {
  if (firebaseAvailable && db && authInstance?.currentUser) {
    try {
      const docRef = doc(db, "matches", match.id);
      await setDoc(docRef, match);
    } catch (e) {
      console.warn("Could not save online state. Syncing local match instead.", e);
    }
  }
  pushLocalMatchUpdate(match);
};

export const fetchWaitingMatches = async (): Promise<MultiplayerMatch[]> => {
  if (firebaseAvailable && db) {
    try {
      const q = query(collection(db, "matches"), where("status", "==", "waiting"), limit(12));
      const snapshot = await getDocs(q);
      const results: MultiplayerMatch[] = [];
      snapshot.forEach((docSnap) => {
        results.push(docSnap.data() as MultiplayerMatch);
      });
      return results;
    } catch (e) {
      console.warn("Could not fetch waiting matches:", e);
    }
  }
  // Local simulated open matches
  const stored: MultiplayerMatch[] = [];
  try {
    for (const key in localStorage) {
      if (key.startsWith("flag_quest_match_")) {
        const item = JSON.parse(localStorage.getItem(key) || "{}");
        if (item && item.status === "waiting") {
          stored.push(item);
        }
      }
    }
  } catch (e) {}
  return stored;
};

export const fetchAllUsers = async (): Promise<UserProfile[]> => {
  if (firebaseAvailable && db) {
    try {
      const q = query(collection(db, "users"), limit(55));
      const snapshot = await getDocs(q);
      const results: UserProfile[] = [];
      snapshot.forEach(docSnap => {
        results.push(docSnap.data() as UserProfile);
      });
      if (results.length > 0) return results;
    } catch (e) {
      console.warn("Could not fetch global users:", e);
    }
  }
  // Local fallback with simulated users to prevent fake accounts
  const localList: UserProfile[] = [];
  try {
    const leaderEntries = getLocalLeaderboard();
    leaderEntries.forEach(entry => {
      localList.push({
        uid: entry.uid,
        displayName: entry.displayName,
        avatarUrl: entry.avatarUrl,
        level: entry.level,
        xp: entry.xp,
        streak: 1,
        lastPlayedDate: "",
        badges: Array(entry.badgeCount).fill({ id: "", name: "", description: "", icon: "", unlockedAt: "" }),
        quizHighScore: 0,
        coins: 100,
        gamesPlayed: 0,
        correctGuesses: 0
      });
    });
  } catch (e) {}
  return localList;
};

export const addRealFriendDirectly = async (userId: string, friendProfile: UserProfile): Promise<Friend> => {
  const newFriend: Friend = {
    uid: friendProfile.uid,
    displayName: friendProfile.displayName,
    avatarUrl: friendProfile.avatarUrl,
    streak: friendProfile.streak || 1,
    xp: friendProfile.xp || 0,
    isOnline: true // assume active
  };

  if (firebaseAvailable && db && authInstance?.currentUser) {
    try {
      await setDoc(doc(db, "users", userId, "friends", friendProfile.uid), newFriend);
    } catch (e) {
      console.warn("Could not save friend to cloud:", e);
    }
  }

  // Also save to localStorage
  const friends = await loadFriends(userId);
  if (!friends.some(f => f.uid === friendProfile.uid)) {
    friends.push(newFriend);
    localStorage.setItem(`flag_quest_friends_${userId}`, JSON.stringify(friends));
  }
  return newFriend;
};
