/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2022 Sofia Lima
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

import { definePluginSettings, migratePluginSetting, migratePluginSettings } from "@api/Settings";
import { Button, LinkButton } from "@components/Button";
import { Card } from "@components/Card";
import { Heading } from "@components/Heading";
import { Margins } from "@components/margins";
import { Paragraph } from "@components/Paragraph";
import { Devs } from "@utils/constants";
import { promptToRestart } from "@utils/promptToRestart";
import { useAwaiter, useForceUpdater } from "@utils/react";
import definePlugin, { OptionType } from "@utils/types";
import { Activity, ActivityAssets, ActivityButton } from "@vencord/discord-types";
import { ActivityFlags, ActivityStatusDisplayType, ActivityType } from "@vencord/discord-types/enums";
import { ApplicationAssetUtils, AuthenticationStore, FluxDispatcher, PresenceStore } from "@webpack/common";

import { LastFMScrobbler } from "./lastfm";
import { invalidateListenBrainzCache, ListenBrainzScrobbler } from "./listenbrainz";

export interface TrackData {
    name: string;
    album: string;
    artist: string;
    trackURL?: string;
    artistURL?: string;
    albumURL?: string;
    imageURL?: string;
    serviceName?: string;
}

export interface ScrobblerBackend {
    name: string,
    id: string,

    fetchTrackData(): Promise<TrackData | null>;
    getUserURL(username: string): string;
}

const enum NameFormat {
    StatusName = "status-name",
    ArtistFirst = "artist-first",
    SongFirst = "song-first",
    ArtistOnly = "artist",
    SongOnly = "song",
    AlbumName = "album",
    ServiceName = "service-name"
}

const DISCORD_APP_ID = "1108588077900898414";
const LASTFM_PLACEHOLDER_IMAGE_HASH = "2a96cbd8b46e442fc41c2b86b821562f";

async function getApplicationAsset(key: string): Promise<string> {
    return (await ApplicationAssetUtils.fetchAssetIds(DISCORD_APP_ID, [key]))[0];
}

function setActivity(activity: Activity | null) {
    FluxDispatcher.dispatch({
        type: "LOCAL_ACTIVITY_UPDATE",
        activity,
        socketId: "LastFM",
    });
}

export const settings = definePluginSettings({
    scrobblerBackend: {
        displayName: "音乐记录服务",
        description: "选择要使用的音乐收听记录服务。",
        type: OptionType.SELECT,
        options: [
            {
                "label": "Last.FM",
                "value": "lastfm",
                "default": true
            },
            {
                "label": "ListenBrainz",
                "value": "listenbrainz"
            },
            {
                "label": "兼容 ListenBrainz（自行托管）",
                "value": "listenbrainz-compatible"
            }
        ] as const
    },
    instanceBaseURL: {
        displayName: "实例基础地址",
        description: "你的 ListenBrainz 实例的基础地址。",
        type: OptionType.STRING,
        placeholder: "https://example.org",
        onChange: invalidateListenBrainzCache
    },
    instanceAPIBaseUrl: {
        displayName: "API 基础地址",
        description: "你的 ListenBrainz API 的基础地址。",
        type: OptionType.STRING,
        placeholder: "https://api.example.org",
        onChange: invalidateListenBrainzCache
    },
    apiKey: {
        displayName: "API 密钥",
        description: "Last.fm 的 API 密钥。此项可选，建议自行配置以免受到公共密钥的频率限制",
        type: OptionType.STRING,
    },
    username: {
        displayName: "用户名",
        description: "音乐服务用户名",
        type: OptionType.STRING,
    },
    shareUsername: {
        displayName: "共享个人资料",
        description: "显示音乐记录服务个人资料的链接",
        type: OptionType.BOOLEAN,
        default: false,
    },
    clickableLinks: {
        displayName: "可点击链接",
        description: "让歌曲、艺人和专辑名称显示为可点击的链接",
        type: OptionType.BOOLEAN,
        default: true,
    },
    hideWithSpotify: {
        displayName: "Spotify 运行时隐藏",
        description: "Spotify 正在运行时隐藏此活动状态",
        type: OptionType.BOOLEAN,
        default: true,
    },
    hideWithActivity: {
        displayName: "显示其他活动时隐藏",
        description: "已有其他活动状态时隐藏此活动状态",
        type: OptionType.BOOLEAN,
        default: false,
    },
    statusName: {
        displayName: "自定义状态文字",
        description: "自定义状态文字。可使用变量：{artist}、{album} 和 {title}",
        type: OptionType.STRING,
        default: "some music",
    },
    statusDisplayType: {
        displayName: "状态显示内容",
        description: "选择是否在成员列表中显示歌曲或艺人名称",
        type: OptionType.SELECT,
        options: [
            {
                label: "不显示（仅显示通用收听提示）",
                value: "off"
            },
            {
                label: "显示艺人名称",
                value: "artist",
                default: true
            },
            {
                label: "显示歌曲名称",
                value: "track"
            }
        ]
    },
    nameFormat: {
        displayName: "状态名称格式",
        description: "选择歌曲名和艺人名在状态中的显示方式",
        type: OptionType.SELECT,
        options: [
            {
                label: "使用自定义状态名称",
                value: NameFormat.StatusName,
                default: true
            },
            {
                label: "使用音乐服务名称（不可用时使用自定义状态文字）",
                value: NameFormat.ServiceName
            },
            {
                label: "使用「艺人 - 歌曲」格式",
                value: NameFormat.ArtistFirst
            },
            {
                label: "使用「歌曲 - 艺人」格式",
                value: NameFormat.SongFirst
            },
            {
                label: "仅显示艺人名称",
                value: NameFormat.ArtistOnly
            },
            {
                label: "仅显示歌曲名称",
                value: NameFormat.SongOnly
            },
            {
                label: "使用专辑名称（歌曲没有专辑时使用自定义状态文字）",
                value: NameFormat.AlbumName
            }
        ],
    },
    useListeningStatus: {
        displayName: "显示为收听活动",
        description: "显示「正在听」，而非「正在玩」",
        type: OptionType.BOOLEAN,
        default: false,
    },
    missingArt: {
        displayName: "缺少专辑封面时",
        description: "没有专辑或专辑封面时的显示方式",
        type: OptionType.SELECT,
        options: [
            {
                label: "使用较大的音乐服务徽标",
                value: "logo",
                default: true
            },
            {
                label: "使用通用占位图",
                value: "placeholder"
            }
        ],
    },
    showLogo: {
        displayName: "显示音乐服务徽标",
        description: "在专辑封面旁显示音乐记录服务的徽标",
        type: OptionType.BOOLEAN,
        default: true,
    },
    showAlbumCover: {
        displayName: "显示专辑封面",
        description: "关闭后将显示占位图，适合隐藏不宜显示的封面",
        type: OptionType.BOOLEAN,
        default: true,
    }
}, {
    apiKey: { hidden() { return this.store.scrobblerBackend !== "lastfm"; } },
    instanceBaseURL: { hidden() { return this.store.scrobblerBackend !== "listenbrainz-compatible"; } },
    instanceAPIBaseUrl: { hidden() { return this.store.scrobblerBackend !== "listenbrainz-compatible"; } },
});

const hasInvalidCustomInstance = () => settings.store.scrobblerBackend === "listenbrainz-compatible" && (!settings.store.instanceAPIBaseUrl || !settings.store.instanceBaseURL);

function CustomInstanceAboutComponent() {
    const { instanceAPIBaseUrl, instanceBaseURL } = settings.store;

    const [signal, forceUpdate] = useForceUpdater(true);

    const [cspAllowed] = useAwaiter(async () => {
        if (!instanceAPIBaseUrl || !instanceBaseURL) return true;
        return await VencordNative.csp.isDomainAllowed(instanceAPIBaseUrl, ["connect-src"]) && await VencordNative.csp.isDomainAllowed(instanceBaseURL, ["connect-src"]);
    }, { fallbackValue: true, deps: [instanceAPIBaseUrl, instanceBaseURL, signal] });

    if (!instanceAPIBaseUrl || !instanceBaseURL)
        return (
            <Card variant="danger">
                <Heading className={Margins.bottom8}>兼容 ListenBrainz 的实例无效</Heading>
                <Paragraph>请提供 <b>API 基础地址</b> 和 <b>实例基础地址</b> 以使用自定义 ListenBrainz 实例，或切换回 ListenBrainz 或 Last.fm。</Paragraph>
            </Card>
        );

    if (!cspAllowed)
        return (
            <Card variant="warning">
                <Heading className={Margins.bottom8}>允许 Vencord 连接 ListenBrainz 实例</Heading>
                <Paragraph>要使用自定义 ListenBrainz 实例，请先允许 Vencord 与其连接。</Paragraph>
                <Button
                    size="small"
                    className={Margins.top8}
                    variant="secondary"
                    onClick={async () => {
                        for (const host of [instanceAPIBaseUrl, instanceBaseURL]) {
                            const res = await VencordNative.csp.requestAddOverride(host, ["connect-src"], "MusicRichPresence");
                            if (!res) return;
                        }
                        forceUpdate();
                        promptToRestart("relaunch");
                    }}
                >
                    允许连接
                </Button>
            </Card>
        );

    return null;
}

migratePluginSettings("MusicRichPresence", "LastFMRichPresence");
migratePluginSetting("MusicRichPresence", "showLastFmLogo", "showLogo");
export default definePlugin({
    name: "MusicRichPresence",
    description: "为 Last.fm 和 ListenBrainz 提供丰富状态",
    tags: ["Activity", "Media"],
    searchTerms: ["lastfm", "LastFMRichPresence"],
    authors: [Devs.Rini, Devs.Ven, Devs.angelcube, Devs.RuiNtD, Devs.blahajZip, Devs.archeruwu],

    settings,

    settingsAboutComponent() {
        if (settings.store.scrobblerBackend === "lastfm")
            return (
                <Card>
                    <Heading tag="h4" className={Margins.bottom20}>Last.FM</Heading>
                    <Heading className={Margins.bottom8}>如何创建 API 密钥</Heading>
                    <Paragraph>任意填写 <strong>Application name（应用名称）</strong> 和 <strong>Application description（应用描述）</strong> ，其余项目留空。</Paragraph>
                    <LinkButton size="small" href="https://www.last.fm/api/account/create" className={Margins.top8}>创建 API 密钥</LinkButton>
                </Card>
            );

        if (settings.store.scrobblerBackend === "listenbrainz-compatible")
            return <CustomInstanceAboutComponent />;

        return null;
    },

    start() {
        this.updatePresence();
        this.updateInterval = setInterval(() => { this.updatePresence(); }, 16000);
    },

    stop() {
        clearInterval(this.updateInterval);
    },

    async updatePresence() {
        const { username } = settings.store;

        if (!username) return;
        if (hasInvalidCustomInstance()) return;

        setActivity(await this.getActivity());
    },

    getLargeImage(track: TrackData): string | undefined {
        if (settings.store.showAlbumCover && track.imageURL && !track.imageURL.includes(LASTFM_PLACEHOLDER_IMAGE_HASH))
            return track.imageURL;

        if (settings.store.missingArt === "placeholder")
            return "placeholder";
    },

    async getActivity(): Promise<Activity | null> {

        if (settings.store.hideWithActivity) {
            if (PresenceStore.getActivities(AuthenticationStore.getId()).some(a => a.application_id !== DISCORD_APP_ID && a.type !== ActivityType.CUSTOM_STATUS)) {
                return null;
            }
        }

        if (settings.store.hideWithSpotify) {
            if (PresenceStore.getActivities(AuthenticationStore.getId()).some(a => a.type === ActivityType.LISTENING && a.application_id !== DISCORD_APP_ID)) {
                // there is already music status because of Spotify or richerCider (probably more)
                return null;
            }
        }

        const scrobbler = settings.store.scrobblerBackend === "lastfm" ? LastFMScrobbler : ListenBrainzScrobbler;

        const trackData = await scrobbler.fetchTrackData();
        if (!trackData) return null;

        const largeImage = this.getLargeImage(trackData);
        const assets: ActivityAssets = largeImage ?
            {
                large_image: await getApplicationAsset(largeImage),
                large_text: trackData.album || undefined,
                ...(settings.store.showLogo && {
                    small_image: await getApplicationAsset(`${scrobbler.id}-small`),
                    small_text: scrobbler.id
                }),
            } : {
                large_image: await getApplicationAsset(`${scrobbler.id}-large`),
                large_text: trackData.album || undefined,
            };

        const buttons: ActivityButton[] = [];

        if (settings.store.shareUsername) {
            buttons.push({
                label: `${scrobbler.name} 个人资料`,
                url: scrobbler.getUserURL(settings.store.username!)
            });
        }

        const statusName = (() => {
            switch (settings.store.nameFormat) {
                case NameFormat.ArtistFirst:
                    return trackData.artist + " - " + trackData.name;
                case NameFormat.SongFirst:
                    return trackData.name + " - " + trackData.artist;
                case NameFormat.ArtistOnly:
                    return trackData.artist;
                case NameFormat.SongOnly:
                    return trackData.name;
                case NameFormat.AlbumName:
                    return trackData.album || settings.store.statusName
                        .replaceAll("{artist}", trackData.artist || "")
                        .replaceAll("{album}", trackData.album || "")
                        .replaceAll("{title}", trackData.name || "");
                case NameFormat.ServiceName:
                    return trackData.serviceName || settings.store.statusName
                        .replaceAll("{artist}", trackData.artist || "")
                        .replaceAll("{album}", trackData.album || "")
                        .replaceAll("{title}", trackData.name || "");
                default:
                    return settings.store.statusName
                        .replaceAll("{artist}", trackData.artist || "")
                        .replaceAll("{album}", trackData.album || "")
                        .replaceAll("{title}", trackData.name || "");
            }
        })();

        const activity: Activity = {
            application_id: DISCORD_APP_ID,
            name: statusName,

            details: trackData.name,
            state: trackData.artist,
            status_display_type: {
                "off": ActivityStatusDisplayType.NAME,
                "artist": ActivityStatusDisplayType.STATE,
                "track": ActivityStatusDisplayType.DETAILS
            }[settings.store.statusDisplayType],

            assets,

            buttons: buttons.length ? buttons.map(v => v.label) : undefined,
            metadata: {
                button_urls: buttons.map(v => v.url),
            },

            type: settings.store.useListeningStatus ? ActivityType.LISTENING : ActivityType.PLAYING,
            flags: ActivityFlags.INSTANCE,
        };

        if (settings.store.clickableLinks) {
            activity.details_url = trackData.trackURL;
            activity.state_url = trackData.artistURL;

            if (trackData.album) {
                activity.assets!.large_url = trackData.albumURL;
            }
        }

        return activity;
    }
});
