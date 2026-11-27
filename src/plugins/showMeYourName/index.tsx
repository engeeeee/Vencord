/*
 * Vencord, a Discord client mod
 * Copyright (c) 2023 rini
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./styles.css";

import { definePluginSettings } from "@api/Settings";
import ErrorBoundary from "@components/ErrorBoundary";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";
import { Channel, Message, User } from "@vencord/discord-types";
import { RelationshipStore, StreamerModeStore } from "@webpack/common";

interface UsernameProps {
    author: { nick: string; authorId: string; };
    channel: Channel;
    message: Message;
    withMentionPrefix?: boolean;
    isRepliedMessage: boolean;
    userOverride?: User;
}

const settings = definePluginSettings({
    mode: {
        type: OptionType.SELECT,
        displayName: "显示模式",
        description: "选择显示用户名和昵称的方式",
        options: [
            { label: "先显示用户名，再显示昵称", value: "user-nick", default: true },
            { label: "先显示昵称，再显示用户名", value: "nick-user" },
            { label: "仅用户名", value: "user" },
            { label: "仅昵称", value: "nick" },
        ],
    },
    friendNicknames: {
        type: OptionType.SELECT,
        displayName: "好友昵称优先级",
        description: "选择好友昵称和服务器昵称的优先顺序",
        options: [
            { label: "仅在私信中显示好友昵称", value: "dms", default: true },
            { label: "优先使用好友昵称", value: "always" },
            { label: "优先使用服务器昵称", value: "fallback" }
        ]
    },
    displayNames: {
        type: OptionType.BOOLEAN,
        displayName: "使用显示名称",
        description: "用显示名称代替用户名",
        default: false
    },
    inReplies: {
        type: OptionType.BOOLEAN,
        default: false,
        displayName: "应用于回复",
        description: "也在回复预览中应用此设置",
    },
});

export default definePlugin({
    name: "ShowMeYourName",
    description: "在昵称旁显示用户名，也可只显示用户名",
    tags: ["Appearance", "Customisation"],
    authors: [Devs.Rini, Devs.TheKodeToad, Devs.rae],
    patches: [
        {
            find: '="SYSTEM_TAG"',
            replacement: {
                // The field is named "userName", but as this is unusual casing, the regex also matches username, in case they change it
                match: /(?<=onContextMenu:\i,children:)\i\?(?=.{0,100}?user[Nn]ame:)/,
                replace: "$self.renderUsername(arguments[0]),_oldChildren:$&"
            }
        },
    ],
    settings,

    renderUsername: ErrorBoundary.wrap(({ author, channel, message, isRepliedMessage, withMentionPrefix, userOverride }: UsernameProps) => {
        try {
            const { mode, friendNicknames, displayNames, inReplies } = settings.store;

            const user = userOverride ?? message.author;
            let username = StreamerModeStore.enabled
                ? user.username[0] + "…"
                : user.username;

            if (displayNames)
                username = user.globalName || username;

            let { nick } = author;

            const friendNickname = RelationshipStore.getNickname(author.authorId);

            if (friendNickname) {
                const shouldUseFriendNickname =
                    friendNicknames === "always" ||
                    (friendNicknames === "dms" && channel.isPrivate()) ||
                    (friendNicknames === "fallback" && !nick);

                if (shouldUseFriendNickname)
                    nick = friendNickname;
            }

            const prefix = withMentionPrefix ? "@" : "";

            if (isRepliedMessage && !inReplies || (username.toLowerCase() === nick.toLowerCase() && mode !== "user"))
                return <>{prefix}{nick}</>;

            if (mode === "user-nick")
                return <>{prefix}{username} <span className="vc-smyn-suffix">{nick}</span></>;

            if (mode === "nick-user")
                return <>{prefix}{nick} <span className="vc-smyn-suffix">{username}</span></>;

            if (mode === "nick")
                return <>{prefix}{nick}</>;

            return <>{prefix}{username}</>;
        } catch {
            return <>{author?.nick}</>;
        }
    }, { noop: true }),
});
