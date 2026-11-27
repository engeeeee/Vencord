/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2022 Vendicated and contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { definePluginSettings } from "@api/Settings";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";
import type { Message } from "@vencord/discord-types";
import { ChannelStore, GuildMemberStore } from "@webpack/common";

const settings = definePluginSettings({
    userList: {
        displayName: "用户列表",
        description:
            "允许或排除提及的用户 ID，用逗号或空格分隔",
        type: OptionType.STRING,
        default: "1234567890123445,1234567890123445",
        multiline: true
    },
    roleList: {
        displayName: "身份组列表",
        description:
            "允许或排除提及的身份组 ID，用逗号或空格分隔",
        type: OptionType.STRING,
        default: "1234567890123445,1234567890123445",
        multiline: true
    },
    shouldPingListed: {
        displayName: "提及规则",
        description: "选择如何处理列表中的用户和身份组",
        type: OptionType.SELECT,
        options: [
            {
                label: "不提及列表中的用户或身份组",
                value: false,
            },
            {
                label: "仅提及列表中的用户或身份组",
                value: true,
                default: true,
            },
        ],
    },
    inverseShiftReply: {
        displayName: "反转 Shift 回复行为",
        description: "反转 Discord 按住 Shift 回复时的行为。启用后，按住 Shift 回复会提及用户",
        type: OptionType.BOOLEAN,
        default: false,
    }
});

export default definePlugin({
    name: "NoReplyMention",
    description: "默认关闭回复时的提及提醒",
    tags: ["Chat", "Notifications"],
    authors: [Devs.DustyAngel47, Devs.rae, Devs.pylix, Devs.outfoxxed],
    settings,

    shouldMention(message: Message, isHoldingShift: boolean) {
        let isListed = settings.store.userList.includes(message.author.id);

        const channel = ChannelStore.getChannel(message.channel_id);
        if (channel?.guild_id && !isListed) {
            const roles = GuildMemberStore.getMember(channel.guild_id, message.author.id)?.roles;
            isListed = !!roles && roles.some(role => settings.store.roleList.includes(role));
        }

        const isExempt = settings.store.shouldPingListed ? isListed : !isListed;
        return settings.store.inverseShiftReply ? isHoldingShift !== isExempt : !isHoldingShift && isExempt;
    },

    patches: [
        {
            find: 'source:"message-actions"',
            replacement: {
                match: /:(\i),shouldMention:!(\i)\.shiftKey/,
                replace: ":$1,shouldMention:$self.shouldMention($1,$2.shiftKey)"
            }
        }
    ],
});
