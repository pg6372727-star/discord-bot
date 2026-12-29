import type { SqliteMigration } from './sqlite';

/**
 * Canonical SQLite schema for the former Mongoose collections.
 * Snowflakes are TEXT (never INTEGER); arrays/maps/nested objects are JSON TEXT.
 * Keep this migration immutable after it ships.
 */
export const SQLITE_MIGRATIONS: readonly SqliteMigration[] = [
    {
        version: 1,
        name: 'initial_kaaju_schema',
        sql: `
            CREATE TABLE IF NOT EXISTS afk (
                user_id TEXT NOT NULL, guild_id TEXT NOT NULL,
                reason TEXT NOT NULL DEFAULT 'No reason provided',
                since INTEGER NOT NULL,
                PRIMARY KEY (user_id, guild_id)
            );
            CREATE TABLE IF NOT EXISTS birthdays (
                user_id TEXT NOT NULL, guild_id TEXT NOT NULL,
                month INTEGER NOT NULL CHECK(month BETWEEN 1 AND 12),
                day INTEGER NOT NULL CHECK(day BETWEEN 1 AND 31),
                year INTEGER, last_announced INTEGER,
                PRIMARY KEY (guild_id, user_id)
            );
            CREATE INDEX IF NOT EXISTS idx_birthdays_calendar ON birthdays(guild_id, month, day);

            CREATE TABLE IF NOT EXISTS blackjack (
                message_id TEXT PRIMARY KEY, user_id TEXT NOT NULL, guild_id TEXT NOT NULL,
                bet REAL NOT NULL, deck TEXT NOT NULL, player_hand TEXT NOT NULL,
                dealer_hand TEXT NOT NULL, finished INTEGER NOT NULL DEFAULT 0,
                created_at INTEGER NOT NULL, opponent_id TEXT, opponent_hand TEXT NOT NULL DEFAULT '[]',
                opponent_bet REAL NOT NULL DEFAULT 0, opponent_done INTEGER NOT NULL DEFAULT 0,
                opponent_deck TEXT NOT NULL DEFAULT '[]', processing INTEGER NOT NULL DEFAULT 0
            );
            CREATE INDEX IF NOT EXISTS idx_blackjack_created ON blackjack(created_at);

            CREATE TABLE IF NOT EXISTS cases (
                id INTEGER PRIMARY KEY AUTOINCREMENT, guild_id TEXT NOT NULL,
                case_id INTEGER NOT NULL, type TEXT NOT NULL, user_id TEXT NOT NULL,
                moderator_id TEXT NOT NULL, reason TEXT NOT NULL, duration TEXT, created_at INTEGER NOT NULL,
                UNIQUE(guild_id, case_id)
            );
            CREATE INDEX IF NOT EXISTS idx_cases_guild_user ON cases(guild_id, user_id);

            CREATE TABLE IF NOT EXISTS economy (
                user_id TEXT NOT NULL, guild_id TEXT NOT NULL, balance REAL NOT NULL DEFAULT 0,
                last_daily_at INTEGER, last_work_at INTEGER, last_rob_at INTEGER, last_taxed_at INTEGER,
                daily_streak INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(user_id, guild_id)
            );
            CREATE INDEX IF NOT EXISTS idx_economy_leaderboard ON economy(guild_id, balance DESC);

            CREATE TABLE IF NOT EXISTS giveaways (
                message_id TEXT PRIMARY KEY, guild_id TEXT NOT NULL, channel_id TEXT NOT NULL,
                host_id TEXT NOT NULL, prize TEXT NOT NULL, winner_count INTEGER NOT NULL DEFAULT 1,
                ends_at INTEGER NOT NULL, ended INTEGER NOT NULL DEFAULT 0,
                entrants TEXT NOT NULL DEFAULT '[]', winners TEXT NOT NULL DEFAULT '[]',
                require_role_id TEXT
            );
            CREATE INDEX IF NOT EXISTS idx_giveaways_guild_ended ON giveaways(guild_id, ended);

            CREATE TABLE IF NOT EXISTS guilds (
                guild_id TEXT PRIMARY KEY, leveling_enabled INTEGER NOT NULL DEFAULT 0,
                log_channel_id TEXT, member_log_channel_id TEXT, moderation_log_channel_id TEXT,
                message_log_channel_id TEXT, voice_log_channel_id TEXT, welcome_channel_id TEXT,
                welcome_message TEXT, farewell_channel_id TEXT, farewell_message TEXT, mute_role_id TEXT,
                ticket_category_id TEXT, ticket_support_role_id TEXT, ticket_count INTEGER NOT NULL DEFAULT 0,
                automod_enabled INTEGER NOT NULL DEFAULT 0, automod_banned_words INTEGER NOT NULL DEFAULT 0,
                automod_spam INTEGER NOT NULL DEFAULT 0, automod_mentions INTEGER NOT NULL DEFAULT 0,
                automod_invites INTEGER NOT NULL DEFAULT 0, automod_action TEXT NOT NULL DEFAULT 'delete',
                automod_timeout_seconds INTEGER NOT NULL DEFAULT 300,
                automod_banned_word_list TEXT NOT NULL DEFAULT '[]',
                automod_mention_limit INTEGER NOT NULL DEFAULT 5,
                warn_thresholds TEXT NOT NULL DEFAULT '[]', level_roles TEXT NOT NULL DEFAULT '[]',
                level_up_channel_id TEXT, autorole_id TEXT, temp_vc_category_id TEXT,
                starboard_enabled INTEGER NOT NULL DEFAULT 0, starboard_channel_id TEXT,
                starboard_emoji TEXT NOT NULL DEFAULT '⭐', starboard_threshold INTEGER NOT NULL DEFAULT 3,
                starboard_ignore_nsfw INTEGER NOT NULL DEFAULT 1,
                anti_raid_enabled INTEGER NOT NULL DEFAULT 0, anti_raid_quarantine_role_id TEXT,
                anti_raid_join_threshold INTEGER NOT NULL DEFAULT 10,
                anti_raid_join_window INTEGER NOT NULL DEFAULT 10, anti_raid_alert_channel_id TEXT,
                anti_raid_locked INTEGER NOT NULL DEFAULT 0, anti_raid_locked_at INTEGER,
                suggest_channel_id TEXT, suggest_approver_role_id TEXT,
                birthday_channel_id TEXT, birthday_message TEXT, birthday_role_id TEXT
            );

            CREATE TABLE IF NOT EXISTS hangman (
                message_id TEXT PRIMARY KEY, user_id TEXT NOT NULL, guild_id TEXT NOT NULL,
                word TEXT NOT NULL, guessed TEXT NOT NULL DEFAULT '[]', wrong INTEGER NOT NULL DEFAULT 0,
                finished INTEGER NOT NULL DEFAULT 0, won INTEGER NOT NULL DEFAULT 0
            );
            CREATE TABLE IF NOT EXISTS heists (
                message_id TEXT PRIMARY KEY, channel_id TEXT NOT NULL, guild_id TEXT NOT NULL,
                leader_id TEXT NOT NULL, entry_fee REAL NOT NULL,
                members TEXT NOT NULL DEFAULT '[]', finished INTEGER NOT NULL DEFAULT 0
            );
            CREATE TABLE IF NOT EXISTS inventories (
                user_id TEXT NOT NULL, guild_id TEXT NOT NULL, items TEXT NOT NULL DEFAULT '[]',
                PRIMARY KEY(user_id, guild_id)
            );
            CREATE TABLE IF NOT EXISTS join_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT, guild_id TEXT NOT NULL, joined_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_join_events_joined ON join_events(joined_at);

            CREATE TABLE IF NOT EXISTS lavalink_sessions (
                node_id TEXT PRIMARY KEY, session_id TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS levels (
                user_id TEXT NOT NULL, guild_id TEXT NOT NULL, xp REAL NOT NULL DEFAULT 0,
                level INTEGER NOT NULL DEFAULT 0, last_xp_at INTEGER,
                PRIMARY KEY(user_id, guild_id)
            );
            CREATE INDEX IF NOT EXISTS idx_levels_leaderboard ON levels(guild_id, xp DESC);
            CREATE TABLE IF NOT EXISTS message_activity (
                guild_id TEXT NOT NULL, date TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0,
                PRIMARY KEY(guild_id, date)
            );

            CREATE TABLE IF NOT EXISTS music_players (
                guild_id TEXT PRIMARY KEY, node_id TEXT NOT NULL, voice_channel_id TEXT NOT NULL,
                text_channel_id TEXT NOT NULL, self_deaf INTEGER NOT NULL DEFAULT 1,
                self_mute INTEGER NOT NULL DEFAULT 0, requester_id TEXT
            );
            CREATE TABLE IF NOT EXISTS music_queues (
                guild_id TEXT PRIMARY KEY, data TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS polls (
                message_id TEXT PRIMARY KEY, guild_id TEXT NOT NULL, channel_id TEXT NOT NULL,
                host_id TEXT NOT NULL, question TEXT NOT NULL, options TEXT NOT NULL,
                votes TEXT NOT NULL DEFAULT '{}', ends_at INTEGER, ended INTEGER NOT NULL DEFAULT 0
            );
            CREATE INDEX IF NOT EXISTS idx_polls_guild_ended ON polls(guild_id, ended);
            CREATE TABLE IF NOT EXISTS punishments (
                id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT NOT NULL CHECK(type IN ('mute', 'ban')),
                guild_id TEXT NOT NULL, user_id TEXT NOT NULL, expires_at INTEGER NOT NULL, mute_role_id TEXT
            );
            CREATE INDEX IF NOT EXISTS idx_punishments_lookup ON punishments(guild_id, user_id, type);

            CREATE TABLE IF NOT EXISTS reaction_roles (
                id INTEGER PRIMARY KEY AUTOINCREMENT, guild_id TEXT NOT NULL, message_id TEXT NOT NULL,
                emoji TEXT NOT NULL, role_id TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_reaction_roles_message ON reaction_roles(guild_id, message_id, emoji);
            CREATE TABLE IF NOT EXISTS reminders (
                id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, guild_id TEXT NOT NULL,
                channel_id TEXT NOT NULL, message TEXT NOT NULL, remind_at INTEGER NOT NULL,
                sent INTEGER NOT NULL DEFAULT 0
            );
            CREATE INDEX IF NOT EXISTS idx_reminders_due ON reminders(sent, remind_at);
            CREATE TABLE IF NOT EXISTS shop_items (
                item_id TEXT PRIMARY KEY, guild_id TEXT NOT NULL, name TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '', price REAL NOT NULL,
                type TEXT NOT NULL CHECK(type IN ('role', 'badge')), role_id TEXT, emoji TEXT,
                enabled INTEGER NOT NULL DEFAULT 1
            );
            CREATE INDEX IF NOT EXISTS idx_shop_guild_enabled ON shop_items(guild_id, enabled);
            CREATE TABLE IF NOT EXISTS starboard_posts (
                id INTEGER PRIMARY KEY AUTOINCREMENT, guild_id TEXT NOT NULL, channel_id TEXT NOT NULL,
                message_id TEXT NOT NULL, starboard_message_id TEXT NOT NULL, star_count INTEGER NOT NULL DEFAULT 0,
                UNIQUE(guild_id, message_id)
            );
            CREATE TABLE IF NOT EXISTS suggestions (
                message_id TEXT PRIMARY KEY, guild_id TEXT NOT NULL, channel_id TEXT NOT NULL,
                author_id TEXT NOT NULL, content TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','denied','implemented')),
                upvotes TEXT NOT NULL DEFAULT '[]', downvotes TEXT NOT NULL DEFAULT '[]',
                staff_id TEXT, staff_reason TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_suggestions_guild_status ON suggestions(guild_id, status);
            CREATE TABLE IF NOT EXISTS temp_vcs (
                channel_id TEXT PRIMARY KEY, guild_id TEXT NOT NULL, owner_id TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS tickets (
                channel_id TEXT PRIMARY KEY, guild_id TEXT NOT NULL, user_id TEXT NOT NULL,
                ticket_number INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'open'
                    CHECK(status IN ('open', 'closed')), created_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_tickets_guild_number ON tickets(guild_id, ticket_number);
            CREATE TABLE IF NOT EXISTS triggers (
                id INTEGER PRIMARY KEY AUTOINCREMENT, guild_id TEXT NOT NULL,
                trigger_text TEXT NOT NULL, response TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_triggers_guild ON triggers(guild_id);
            CREATE TABLE IF NOT EXISTS warns (
                id INTEGER PRIMARY KEY AUTOINCREMENT, guild_id TEXT NOT NULL, user_id TEXT NOT NULL,
                moderator_id TEXT NOT NULL, reason TEXT NOT NULL, created_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_warns_guild_user ON warns(guild_id, user_id);
            CREATE TABLE IF NOT EXISTS wordle (
                user_id TEXT NOT NULL, date TEXT NOT NULL, guesses TEXT NOT NULL DEFAULT '[]',
                won INTEGER NOT NULL DEFAULT 0, finished INTEGER NOT NULL DEFAULT 0,
                PRIMARY KEY(user_id, date)
            );
        `,
    },
];
