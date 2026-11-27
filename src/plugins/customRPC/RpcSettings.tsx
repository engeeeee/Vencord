/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./settings.css";

import { isPluginEnabled } from "@api/PluginManager";
import { Button } from "@components/Button";
import { Card } from "@components/Card";
import { Divider } from "@components/Divider";
import { Flex } from "@components/Flex";
import { Heading } from "@components/Heading";
import { PlusIcon } from "@components/Icons";
import { Paragraph } from "@components/Paragraph";
import { resolveError } from "@components/settings/tabs/plugins/components/Common";
import { debounce } from "@shared/debounce";
import { classNameFactory } from "@utils/css";
import { confirmAction } from "@utils/discord";
import { ActivityType } from "@vencord/discord-types/enums";
import { Select, TextInput, useState } from "@webpack/common";

import CustomRPCPlugin, { ActivityConfig, ActivityPreview, RpcProfile, selectedProfile, selectProfile, setRpc, settings, TimestampMode } from ".";

const cl = classNameFactory("vc-customRPC-settings-");

type SettingsKey = keyof ActivityConfig;

interface TextOption<T> {
    settingsKey: SettingsKey;
    label: string;
    disabled?: boolean;
    transform?: (value: string) => T;
    isValid?: (value: T) => true | string;
}

interface SelectOption<T> {
    settingsKey: SettingsKey;
    label: string;
    disabled?: boolean;
    options: { label: string; value: T; default?: boolean; }[];
}

const makeValidator = (maxLength: number, isRequired = false) => (value: string) => {
    if (isRequired && !value) return "此项为必填项。";
    if (value.length > maxLength) return `最多允许 ${maxLength} 个字符。`;
    return true;
};

const maxLength128 = makeValidator(128);

function isAppIdValid(value: string) {
    if (value && !/^\d{16,21}$/.test(value)) {
        return "请输入有效的 Discord ID。";
    }
    return true;
}

const updateRPC = debounce(() => {
    if (isPluginEnabled(CustomRPCPlugin.name)) {
        setRpc();
    }
});

function editProfile(changes: Partial<RpcProfile>) {
    const selected = selectedProfile()!;
    settings.store.profiles = settings.plain.profiles!.map(profile =>
        profile.id === selected.id ? { ...profile, ...changes } : profile
    );
    updateRPC();
}

function isStreamLinkValid(value: string) {
    if (!/https?:\/\/(www\.)?(twitch\.tv|youtube\.com)\/\w+/.test(value)) return "请输入有效的直播链接。";
    if (value && value.length > 512) return "直播链接不能超过 512 个字符。";
    return true;
}

function parseNumber(value: string) {
    return value ? parseInt(value, 10) : 0;
}

function isNumberValid(value: number) {
    if (isNaN(value)) return "请输入数字。";
    if (value < 0) return "请输入正数。";
    return true;
}

function isUrlValid(value: string) {
    if (value && !/^https?:\/\/.+/.test(value)) return "请输入有效的链接。";
    return true;
}

function isImageKeyValid(value: string) {
    if (/https?:\/\/(cdn|media)\.discordapp\.(com|net)\//.test(value)) return "请改用 Imgur 图片链接。";
    if (/https?:\/\/(?!i\.)?imgur\.com\//.test(value)) return "Imgur 链接必须是图片直链（如 https://i.imgur.com/…）。请右键点击图片并选择「复制图片地址」。";
    if (/https?:\/\/(?!media\.)?tenor\.com\//.test(value)) return "Tenor 链接必须是图片直链（如 https://media.tenor.com/…）。请右键点击动图并选择「复制图片地址」。";
    return true;
}

function PairSetting<T>(props: { data: [TextOption<T>, TextOption<T>]; }) {
    const [left, right] = props.data;

    return (
        <div className={cl("pair")}>
            <SingleSetting {...left} />
            <SingleSetting {...right} />
        </div>
    );
}

function SingleSetting<T>({ settingsKey, label, disabled, isValid, transform }: TextOption<T>) {
    const [state, setState] = useState(selectedProfile()![settingsKey] ?? "");
    const [error, setError] = useState<string | null>(null);

    function handleChange(newValue: any) {
        if (transform) newValue = transform(newValue);

        const valid = isValid?.(newValue) ?? true;

        setState(newValue);
        setError(resolveError(valid));

        if (valid === true) {
            editProfile({ [settingsKey]: newValue });
        }
    }

    return (
        <div className={cl("single", { disabled })}>
            <Heading>{label}</Heading>
            <TextInput
                type="text"
                placeholder={"请输入值"}
                value={state}
                onChange={handleChange}
                disabled={disabled}
            />
            {error && <Paragraph className={cl("error")}>{error}</Paragraph>}
        </div>
    );
}

function SelectSetting<T>({ settingsKey, label, options, disabled }: SelectOption<T>) {
    return (
        <div className={cl("single", { disabled })}>
            <Heading>{label}</Heading>
            <Select
                placeholder={"请选择一项"}
                options={options}
                maxVisibleItems={5}
                closeOnSelect={true}
                select={v => {
                    editProfile({ [settingsKey]: v });
                }}
                isSelected={v => v === selectedProfile()![settingsKey]}
                serialize={v => String(v)}
                isDisabled={disabled}
            />
        </div>
    );
}

export function RPCSettings() {
    const { profiles = [] } = settings.use(["profiles", "selectedProfileId"]);
    const profile = selectedProfile();

    function addProfile() {
        const id = crypto.randomUUID();
        const newProfile = { id, label: "新建配置" };
        settings.store.profiles = [...(settings.plain.profiles ?? []), newProfile];
        selectProfile(id);
    }

    function deleteProfile(target: RpcProfile) {
        confirmAction({
            title: "删除配置",
            subtitle: `要删除「${target.label}」吗？`,
            confirmText: "删除",
            onConfirm() {
                settings.store.profiles = settings.plain.profiles!.filter(p => p.id !== target.id);
                selectProfile(selectedProfile()?.id);
            }
        });
    }

    return (
        <div className={cl("root")}>
            <Heading>配置</Heading>
            <Select
                placeholder="请选择配置"
                options={[
                    ...profiles.map(p => ({ label: p.label || "未命名配置", value: p.id })),
                    { label: "添加配置", value: "add" }
                ]}
                renderOptionLabel={({ label, value }) => value === "add"
                    ? <Flex alignItems="center" gap=".5em"><PlusIcon width={16} height={16} />{label}</Flex>
                    : label
                }
                select={id => {
                    if (id === "add") {
                        addProfile();
                    } else {
                        selectProfile(id);
                    }
                }}
                isSelected={id => id === profile?.id}
                serialize={id => id}
                closeOnSelect
            />
            {profile && (
                <Card key={profile.id} className={cl("root")} defaultPadding>
                    <Heading>配置名称</Heading>
                    <TextInput value={profile.label} onChange={label => editProfile({ label })} />

                    <ActivityPreview profile={profile} />
                    <ActivityEditor profile={profile} />

                    <Button variant="dangerSecondary" onClick={() => deleteProfile(profile)}>
                        删除配置
                    </Button>
                </Card>
            )}
        </div>
    );
}

function ActivityEditor({ profile: s }: { profile: RpcProfile; }) {
    return (
        <div className={cl("root")}>
            <SelectSetting
                settingsKey="type"
                label="活动类型"
                options={[
                    {
                        label: "正在玩",
                        value: ActivityType.PLAYING,
                        default: true
                    },
                    {
                        label: "正在直播",
                        value: ActivityType.STREAMING
                    },
                    {
                        label: "正在听",
                        value: ActivityType.LISTENING
                    },
                    {
                        label: "正在观看",
                        value: ActivityType.WATCHING
                    },
                    {
                        label: "正在竞赛",
                        value: ActivityType.COMPETING
                    }
                ]}
            />

            <PairSetting data={[
                { settingsKey: "appID", label: "应用 ID（可选）", isValid: isAppIdValid },
                { settingsKey: "appName", label: "应用名称", isValid: makeValidator(128, true) },
            ]} />

            <PairSetting data={[
                { settingsKey: "details", label: "详情（第一行）", isValid: maxLength128 },
                { settingsKey: "detailsURL", label: "详情链接", isValid: isUrlValid },
            ]} />

            <PairSetting data={[
                { settingsKey: "state", label: "状态（第二行）", isValid: maxLength128 },
                { settingsKey: "stateURL", label: "状态链接", isValid: isUrlValid },
            ]} />

            <SingleSetting
                settingsKey="streamLink"
                label="直播链接（Twitch 或 YouTube，仅用于直播活动）"
                disabled={s.type !== ActivityType.STREAMING}
                isValid={isStreamLinkValid}
            />

            <PairSetting data={[
                {
                    settingsKey: "partySize",
                    label: "队伍人数",
                    transform: parseNumber,
                    isValid: isNumberValid,
                    disabled: s.type !== ActivityType.PLAYING,
                },
                {
                    settingsKey: "partyMaxSize",
                    label: "队伍人数上限",
                    transform: parseNumber,
                    isValid: isNumberValid,
                    disabled: s.type !== ActivityType.PLAYING,
                },
            ]} />

            <Divider />

            <PairSetting data={[
                { settingsKey: "imageBig", label: "大图链接或资源键", isValid: isImageKeyValid },
                { settingsKey: "imageBigTooltip", label: "大图提示文字", isValid: maxLength128 },
            ]} />
            <SingleSetting settingsKey="imageBigURL" label="大图点击跳转链接" isValid={isUrlValid} />

            <PairSetting data={[
                { settingsKey: "imageSmall", label: "小图链接或资源键", isValid: isImageKeyValid },
                { settingsKey: "imageSmallTooltip", label: "小图提示文字", isValid: maxLength128 },
            ]} />
            <SingleSetting settingsKey="imageSmallURL" label="小图点击跳转链接" isValid={isUrlValid} />

            <Divider />

            <PairSetting data={[
                { settingsKey: "buttonOneText", label: "按钮 1 文字", isValid: makeValidator(31) },
                { settingsKey: "buttonOneURL", label: "按钮 1 链接", isValid: isUrlValid },
            ]} />
            <PairSetting data={[
                { settingsKey: "buttonTwoText", label: "按钮 2 文字", isValid: makeValidator(31) },
                { settingsKey: "buttonTwoURL", label: "按钮 2 链接", isValid: isUrlValid },
            ]} />

            <Divider />

            <SelectSetting
                settingsKey="timestampMode"
                label="时间戳模式"
                options={[
                    {
                        label: "无",
                        value: TimestampMode.NONE,
                        default: true
                    },
                    {
                        label: "从 Discord 启动时起",
                        value: TimestampMode.NOW
                    },
                    {
                        label: "使用当前时间（24 小时后不重置）",
                        value: TimestampMode.TIME
                    },
                    {
                        label: "自定义",
                        value: TimestampMode.CUSTOM
                    }
                ]}
            />

            <PairSetting data={[
                {
                    settingsKey: "startTime",
                    label: "开始时间戳（毫秒）",
                    transform: parseNumber,
                    isValid: isNumberValid,
                    disabled: s.timestampMode !== TimestampMode.CUSTOM,
                },
                {
                    settingsKey: "endTime",
                    label: "结束时间戳（毫秒）",
                    transform: parseNumber,
                    isValid: isNumberValid,
                    disabled: s.timestampMode !== TimestampMode.CUSTOM,
                },
            ]} />
        </div>
    );
}
