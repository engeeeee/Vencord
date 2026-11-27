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

import ErrorBoundary from "@components/ErrorBoundary";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { cl } from "@plugins/showHiddenChannels";
import { classes } from "@utils/misc";
import { formatDurationVerbose } from "@utils/text";
import type { Channel } from "@vencord/discord-types";
import { ChannelType } from "@vencord/discord-types/enums";
import { findCssClassesLazy } from "@webpack";
import { PermissionsBits, PermissionStore } from "@webpack/common";

const enum SortOrderTypes {
    LATEST_ACTIVITY = 0,
    CREATION_DATE = 1
}

const enum ForumLayoutTypes {
    DEFAULT = 0,
    LIST = 1,
    GRID = 2
}

const enum VideoQualityModes {
    AUTO = 1,
    FULL = 2
}

const enum ChannelFlags {
    PINNED = 1 << 1,
    REQUIRE_TAG = 1 << 4
}

const ChatScrollClasses = findCssClassesLazy("auto", "managedReactiveScroller", "customTheme");

const ChannelTypesToChannelNames = {
    [ChannelType.GUILD_TEXT]: "text",
    [ChannelType.GUILD_ANNOUNCEMENT]: "announcement",
    [ChannelType.GUILD_FORUM]: "forum",
    [ChannelType.GUILD_VOICE]: "voice",
    [ChannelType.GUILD_STAGE_VOICE]: "stage"
};

const SortOrderTypesToNames = {
    [SortOrderTypes.LATEST_ACTIVITY]: "最近活跃",
    [SortOrderTypes.CREATION_DATE]: "创建时间"
};

const ForumLayoutTypesToNames = {
    [ForumLayoutTypes.DEFAULT]: "未设置",
    [ForumLayoutTypes.LIST]: "列表视图",
    [ForumLayoutTypes.GRID]: "图库视图"
};

const VideoQualityModesToNames = {
    [VideoQualityModes.AUTO]: "Automatic",
    [VideoQualityModes.FULL]: "720p"
};

// Icon from the modal when clicking a message link you don't have access to view
const HiddenChannelLogo = "/assets/433e3ec4319a9d11b0cbe39342614982.svg";

function HiddenChannelLockScreen({ channel }: { channel: Channel; }) {
    const {
        type,
        defaultForumLayout,
        defaultAutoArchiveDuration,
        rateLimitPerUser,
        defaultThreadRateLimitPerUser,
        defaultSortOrder,
        bitrate,
        rtcRegion,
        videoQualityMode
    } = channel;

    return (
        <div className={classes(ChatScrollClasses.auto, ChatScrollClasses.customTheme, ChatScrollClasses.managedReactiveScroller)}>
            <div className={cl("container")}>
                <img className={cl("logo")} src={HiddenChannelLogo} />

                <div className={cl("heading-container")}>
                    <Heading tag="h1" size="xxl">这是一个 {!PermissionStore.can(PermissionsBits.VIEW_CHANNEL, channel) ? "隐藏的" : "已锁定的"} {ChannelTypesToChannelNames[type]} 频道</Heading>
                </div>

                {(!channel.isGuildVoice() && !channel.isGuildStageVoice()) && (
                    <Paragraph size="lg">
                        你无法查看此频道的名称或 {channel.isForumChannel() ? "帖子" : "消息"} 。
                    </Paragraph>
                )}

                {(rateLimitPerUser ?? 0) > 0 &&
                    <Paragraph size="md">慢速模式： {formatDurationVerbose(rateLimitPerUser!, "seconds")}</Paragraph>
                }
                {(defaultThreadRateLimitPerUser ?? 0) > 0 &&
                    <Paragraph size="md">
                        子区默认慢速模式： {formatDurationVerbose(defaultThreadRateLimitPerUser!, "seconds")}
                    </Paragraph>
                }
                {((channel.isGuildVoice() || channel.isGuildStageVoice()) && bitrate != null) &&
                    <Paragraph size="md">比特率： {bitrate} 比特</Paragraph>
                }
                {rtcRegion !== undefined &&
                    <Paragraph size="md">区域： {rtcRegion ?? "自动"}</Paragraph>
                }
                {(channel.isGuildVoice() || channel.isGuildStageVoice()) &&
                    <Paragraph size="md">视频画质模式： {VideoQualityModesToNames[videoQualityMode ?? VideoQualityModes.AUTO]}</Paragraph>
                }
                {(defaultAutoArchiveDuration ?? 0) > 0 &&
                    <Paragraph size="md">
                        默认归档时间，适用于不活跃的 {channel.isForumChannel() ? "帖子" : "子区"}:
                        {" " + formatDurationVerbose(defaultAutoArchiveDuration!, "minutes")}
                    </Paragraph>
                }
                {defaultForumLayout != null &&
                    <Paragraph size="md">默认布局： {ForumLayoutTypesToNames[defaultForumLayout]}</Paragraph>
                }
                {defaultSortOrder != null &&
                    <Paragraph size="md">默认排序： {SortOrderTypesToNames[defaultSortOrder]}</Paragraph>
                }
                {channel.hasFlag(ChannelFlags.REQUIRE_TAG) &&
                    <Paragraph size="md">在此论坛发帖须设置标签。</Paragraph>
                }
            </div>
        </div>
    );
}

export default ErrorBoundary.wrap(HiddenChannelLockScreen);
