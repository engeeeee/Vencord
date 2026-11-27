/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2023 Vendicated and contributors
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

import { isPluginEnabled } from "@api/PluginManager";
import { definePluginSettings, PlainSettings, SettingsStore } from "@api/Settings";
import { getUserSettingLazy } from "@api/UserSettings";
import { Button } from "@components/Button";
import { Card } from "@components/Card";
import { Flex } from "@components/Flex";
import { Heading } from "@components/Heading";
import { Link } from "@components/Link";
import { OrderedList } from "@components/List";
import { Paragraph } from "@components/Paragraph";
import { Devs } from "@utils/constants";
import { isTruthy } from "@utils/guards";
import { Logger } from "@utils/Logger";
import { useAwaiter } from "@utils/react";
import definePlugin, { OptionType } from "@utils/types";
import { Activity } from "@vencord/discord-types";
import { ActivityType } from "@vencord/discord-types/enums";
import { findByCodeLazy, findComponentByCodeLazy } from "@webpack";
import { ApplicationAssetUtils, FluxDispatcher, Menu, React, UserStore } from "@webpack/common";

import { RPCSettings } from "./RpcSettings";

const useProfileThemeStyle = findByCodeLazy("profileThemeStyle:", "--profile-gradient-primary-color");
const ActivityView = findComponentByCodeLazy(".party?(0", "USER_PROFILE_ACTIVITY");

const ShowCurrentGame = getUserSettingLazy<boolean>("status", "showCurrentGame")!;

async function getApplicationAsset(appID: string, key: string): Promise<string> {
    return (await ApplicationAssetUtils.fetchAssetIds(appID, [key]))[0];
}

export const enum TimestampMode {
    NONE,
    NOW,
    TIME,
    CUSTOM,
}

export interface ActivityConfig {
    appID?: string;
    appName?: string;
    details?: string;
    detailsURL?: string;
    state?: string;
    stateURL?: string;
    type?: ActivityType;
    streamLink?: string;
    timestampMode?: TimestampMode;
    startTime?: number;
    endTime?: number;
    imageBig?: string;
    imageBigURL?: string;
    imageBigTooltip?: string;
    imageSmall?: string;
    imageSmallURL?: string;
    imageSmallTooltip?: string;
    buttonOneText?: string;
    buttonOneURL?: string;
    buttonTwoText?: string;
    buttonTwoURL?: string;
    partySize?: number;
    partyMaxSize?: number;
}

export interface RpcProfile extends ActivityConfig {
    id: string;
    label: string;
}

export const settings = definePluginSettings({
    enablePresence: {
        type: OptionType.BOOLEAN,
        displayName: "启用活动状态",
        description: "是否显示自定义活动状态",
        default: true,
        onChange: enabled => {
            if (isPluginEnabled("CustomRPC")) {
                setRpc(!enabled);
            }
        }
    },
    config: {
        type: OptionType.COMPONENT,
        component: RPCSettings
    },
}).withPrivateSettings<{
    profiles?: RpcProfile[];
    selectedProfileId?: string;
}>();

function migrateProfiles() {
    const legacy = PlainSettings.plugins.CustomRPC;
    if (!legacy || legacy.profiles) {
        return;
    }

    const keys = [
        "appID", "appName", "details", "detailsURL",
        "state", "stateURL", "type", "streamLink",
        "timestampMode", "startTime", "endTime", "imageBig",
        "imageBigURL", "imageBigTooltip", "imageSmall", "imageSmallURL",
        "imageSmallTooltip", "buttonOneText", "buttonOneURL", "buttonTwoText",
        "buttonTwoURL", "partySize", "partyMaxSize",
    ] as const;
    const config: ActivityConfig = {};
    for (const key of keys) {
        if (key in legacy) {
            Object.assign(config, { [key]: legacy[key] });
            delete legacy[key];
        }
    }

    if (Object.keys(config).length) {
        legacy.profiles = [{ ...config, id: "default", label: config.appName || "默认" }];
        SettingsStore.markAsChanged();
    }
}

migrateProfiles();

export function selectedProfile() {
    const { profiles, selectedProfileId } = settings.plain;
    return profiles?.find(profile => profile.id === selectedProfileId) ?? profiles?.[0];
}

export function selectProfile(id: string | undefined) {
    settings.store.selectedProfileId = id;
    if (isPluginEnabled("CustomRPC")) {
        setRpc();
    }
}

async function createActivity(profile: RpcProfile): Promise<Activity | undefined> {
    if (!profile.appName) {
        return;
    }

    const {
        appID,
        appName,
        details,
        detailsURL,
        state,
        stateURL,
        type,
        streamLink,
        startTime,
        endTime,
        imageBig,
        imageBigURL,
        imageBigTooltip,
        imageSmall,
        imageSmallURL,
        imageSmallTooltip,
        buttonOneText,
        buttonOneURL,
        buttonTwoText,
        buttonTwoURL,
        partyMaxSize,
        partySize,
        timestampMode
    } = profile;

    const applicationId = appID || "0";
    const activity: Activity = {
        application_id: applicationId,
        name: appName,
        state,
        details,
        type: type ?? ActivityType.PLAYING,
        flags: 1 << 0,
    };

    if (type === ActivityType.STREAMING) activity.url = streamLink;

    switch (timestampMode) {
        case TimestampMode.NOW:
            activity.timestamps = {
                start: Date.now()
            };
            break;
        case TimestampMode.TIME:
            activity.timestamps = {
                start: Date.now() - (new Date().getHours() * 3600 + new Date().getMinutes() * 60 + new Date().getSeconds()) * 1000
            };
            break;
        case TimestampMode.CUSTOM:
            if (startTime || endTime) {
                activity.timestamps = {};
                if (startTime) activity.timestamps.start = startTime;
                if (endTime) activity.timestamps.end = endTime;
            }
            break;
        case TimestampMode.NONE:
        default:
            break;
    }

    if (detailsURL) {
        activity.details_url = detailsURL;
    }

    if (stateURL) {
        activity.state_url = stateURL;
    }

    if (buttonOneText) {
        activity.buttons = [
            buttonOneText,
            buttonTwoText
        ].filter(isTruthy);

        activity.metadata = {
            button_urls: [
                buttonOneURL,
                buttonTwoURL
            ].filter(isTruthy)
        };
    }

    if (imageBig) {
        activity.assets = {
            large_image: await getApplicationAsset(applicationId, imageBig),
            large_text: imageBigTooltip || undefined,
            large_url: imageBigURL || undefined
        };
    }

    if (imageSmall) {
        activity.assets = {
            ...activity.assets,
            small_image: await getApplicationAsset(applicationId, imageSmall),
            small_text: imageSmallTooltip || undefined,
            small_url: imageSmallURL || undefined
        };
    }

    if (partyMaxSize && partySize) {
        activity.party = {
            size: [partySize, partyMaxSize]
        };
    }

    for (const k in activity) {
        if (k === "type") continue;
        const v = activity[k];
        if (!v || v.length === 0)
            delete activity[k];
    }

    return activity;
}

let revision = 0;

export async function setRpc(disable = !settings.store.enablePresence) {
    const currentRevision = ++revision;
    const profile = selectedProfile();
    let activity: Activity | undefined;
    if (!disable && profile) {
        try {
            activity = await createActivity(profile);
        } catch (error) {
            new Logger("CustomRPC").error(`Failed to publish profile "${profile.label}"`, error);
        }
    }

    if (currentRevision === revision) {
        FluxDispatcher.dispatch({
            type: "LOCAL_ACTIVITY_UPDATE",
            socketId: "CustomRPC",
            activity: activity ?? null
        });
    }
}

export function ActivityPreview({ profile }: { profile: RpcProfile; }) {
    const [activity] = useAwaiter(() => createActivity(profile), { fallbackValue: undefined, deps: [profile] });
    const { profileThemeStyle } = useProfileThemeStyle({});
    const user = UserStore.getCurrentUser();

    if (!activity) {
        return null;
    }

    return (
        <div style={{ width: "284px", maxWidth: "100%", ...profileThemeStyle, borderRadius: 8, background: "var(--background-mod-muted)" }}>
            <ActivityView activity={activity} user={user} currentUser={user} />
        </div>
    );
}

export default definePlugin({
    name: "CustomRPC",
    description: "为 Discord 个人资料添加可完全自定义的丰富状态（游戏状态）",
    tags: ["Activity", "Customisation"],
    authors: [Devs.captain, Devs.AutumnVN, Devs.nin0dev, Devs.c0nnorgg],
    dependencies: ["UserSettingsAPI"],
    requiresRestart: false,
    settings,

    toolboxActions() {
        const { enablePresence, profiles = [] } = settings.use(["enablePresence", "profiles", "selectedProfileId"]);
        const selected = selectedProfile();

        return (
            <Menu.MenuGroup>
                <Menu.MenuCheckboxItem
                    id="custom-rpc-toggle-toolbox"
                    label="显示自定义 RPC"
                    checked={enablePresence}
                    action={() => {
                        settings.store.enablePresence = !enablePresence;
                        setRpc();
                    }}
                />
                {profiles.length > 0 && (
                    <Menu.MenuItem id="custom-rpc-profiles" label="RPC 配置">
                        {profiles.map(profile => (
                            <Menu.MenuRadioItem
                                group="custom-rpc-profiles"
                                key={profile.id}
                                id={`custom-rpc-profile-${profile.id}`}
                                label={profile.label || "未命名配置"}
                                checked={profile.id === selected?.id}
                                action={() => selectProfile(profile.id)}
                            />
                        ))}
                    </Menu.MenuItem>
                )}
            </Menu.MenuGroup>
        );
    },

    start: setRpc,
    stop: () => setRpc(true),

    flux: {
        START_SESSION() {
            FluxDispatcher.wait(() => setRpc());
        }
    },

    patches: [
        {
            // Discord hides buttons on your own Rich Presence for some reason. This patch disables that behaviour
            find: ".USER_PROFILE_ACTIVITY_BUTTONS),",
            replacement: {
                match: /.getId\(\)===\i.id/,
                replace: "$& && false"
            }
        }
    ],

    settingsAboutComponent: () => {
        const { enablePresence } = settings.use(["enablePresence"]);
        const gameActivityEnabled = ShowCurrentGame.useSetting();

        return (
            <Flex flexDirection="column" gap=".5em">
                {!enablePresence && (
                    <Card variant="warning">
                        <Flex flexDirection="column" gap=".5em" alignItems="flex-start">
                            <Heading tag="h4" weight="bold">自定义 RPC 已禁用</Heading>
                            <Paragraph>「启用活动状态」已关闭，因此你的活动状态不会显示。如需显示，请在下方启用。</Paragraph>
                            <Button
                                variant="overlayPrimary"
                                onClick={() => settings.store.enablePresence = true}
                            >
                                启用活动状态
                            </Button>
                        </Flex>
                    </Card>
                )}
                {!gameActivityEnabled && (
                    <Card variant="danger">
                        <Flex flexDirection="column" gap=".5em" alignItems="flex-start">
                            <Heading tag="h4" weight="bold">活动共享已禁用</Heading>
                            <Paragraph>你尚未启用活动共享，其他人无法看到你的自定义丰富状态。</Paragraph>

                            <Button
                                variant="overlayPrimary"
                                onClick={() => ShowCurrentGame.updateSetting(true)}
                            >
                                启用活动共享
                            </Button>
                        </Flex>
                    </Card>
                )}

                <Flex flexDirection="column" gap=".5em">
                    <Card>
                        <Heading>图片</Heading>
                        <Paragraph>要使用图片链接，请先将图片上传到 Imgur：</Paragraph>
                        <OrderedList>
                            <li>打开 <Link href="https://imgur.com/upload">Imgur</Link> 并上传图片。</li>
                            <li>上传完成后右键点击图片，选择「复制图片地址」。</li>
                            <li>将复制的地址用作图片链接。</li>
                        </OrderedList>
                        <Paragraph>如需使用应用资源：</Paragraph>
                        <OrderedList>
                            <li>前往 <Link href="https://discord.com/developers/applications">Discord 开发者门户</Link> 创建应用并获取应用 ID。
                            </li>
                            <li>进入「Rich Presence」选项卡并上传图片。</li>
                        </OrderedList>
                    </Card>
                    <Card variant="warning">
                        <Heading>注意</Heading>
                        <Paragraph>
                            你无法在自己的个人资料中看到这些按钮，但其他人可以看到。
                        </Paragraph>
                        <Paragraph>
                            某些特殊 Unicode 字符（如 𝖑𝖎𝖐𝖊 𝖙𝖍𝖎𝖘 这样的「字体」）可能导致丰富状态无法显示。遇到此问题时请尝试使用普通文字。
                        </Paragraph>
                    </Card>
                </Flex>
            </Flex>
        );
    }
});
