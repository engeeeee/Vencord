/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { openNotificationLogModal } from "@api/Notifications/notificationLog";
import { useSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { ErrorCard } from "@components/ErrorCard";
import { Flex } from "@components/Flex";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { Margins } from "@utils/margins";
import { identity } from "@utils/misc";
import { Modal, openModal, Select, Slider } from "@webpack/common";

export function NotificationSection() {
    return (
        <section className={Margins.top16}>
            <Heading className={Margins.bottom8}>通知</Heading>
            <Paragraph className={Margins.bottom8}>
                管理 Vencord 发送的通知。Discord 的消息等通知由 Discord 自行管理。
            </Paragraph>
            <Flex>
                <Button onClick={openNotificationSettingsModal}>
                    通知设置
                </Button>
                <Button onClick={openNotificationLogModal}>
                    查看通知日志
                </Button>
            </Flex>
        </section>
    );
}

export function openNotificationSettingsModal() {
    openModal(props => (
        <Modal
            {...props}
            size="lg"
            title="通知设置"
        >
            <NotificationSettings />
        </Modal>
    ));
}

function NotificationSettings() {
    const settings = useSettings(["notifications.*"]).notifications;

    return (
        <>
            <Heading className={Margins.bottom8}>通知样式</Heading>
            {settings.useNative !== "never" && Notification?.permission === "denied" && (
                <ErrorCard style={{ padding: "1em" }} className={Margins.bottom8}>
                    <Heading className={Margins.bottom8}>桌面通知权限已被拒绝</Heading>
                    <Paragraph>你已拒绝通知权限，因此桌面通知无法显示。</Paragraph>
                </ErrorCard>
            )}
            <Paragraph className={Margins.bottom8}>
                部分插件会向你发送通知，共有两种通知样式：
                <ul>
                    <li><strong>Vencord 通知</strong>：在应用内显示的通知</li>
                    <li><strong>桌面通知</strong>：系统原生桌面通知（类似被提及时收到的通知）</li>
                </ul>
            </Paragraph>
            <Select
                placeholder="通知样式"
                options={[
                    { label: "仅在 Discord 处于非活动状态时使用桌面通知", value: "not-focused", default: true },
                    { label: "始终使用桌面通知", value: "always" },
                    { label: "始终使用 Vencord 通知", value: "never" },
                ] satisfies Array<{ value: typeof settings["useNative"]; } & Record<string, any>>}
                closeOnSelect={true}
                select={v => settings.useNative = v}
                isSelected={v => v === settings.useNative}
                serialize={identity}
            />

            <Heading className={Margins.top16 + " " + Margins.bottom8}>通知位置</Heading>
            <Select
                isDisabled={settings.useNative === "always"}
                placeholder="通知位置"
                options={[
                    { label: "右下角", value: "bottom-right", default: true },
                    { label: "右上角", value: "top-right" },
                ] satisfies Array<{ value: typeof settings["position"]; } & Record<string, any>>}
                select={v => settings.position = v}
                isSelected={v => v === settings.position}
                serialize={identity}
            />

            <Heading className={Margins.top16 + " " + Margins.bottom8}>通知显示时长</Heading>
            <Paragraph className={Margins.bottom16}>设为 0 秒时，通知将一直显示</Paragraph>
            <Slider
                disabled={settings.useNative === "always"}
                markers={[0, 1000, 2500, 5000, 10_000, 20_000]}
                minValue={0}
                maxValue={20_000}
                initialValue={settings.timeout}
                onValueChange={v => settings.timeout = v}
                onValueRender={v => (v / 1000).toFixed(2) + "s"}
                onMarkerRender={v => (v / 1000) + "s"}
                stickToMarkers={false}
            />

            <Heading className={Margins.top16 + " " + Margins.bottom8}>通知日志上限</Heading>
            <Paragraph className={Margins.bottom16}>
                达到上限时将移除旧通知。设为 <code>0</code> 可禁用通知日志，设为 <code>∞</code> 则永不自动移除旧通知
            </Paragraph>
            <Slider
                markers={[0, 25, 50, 75, 100, 200]}
                minValue={0}
                maxValue={200}
                stickToMarkers={true}
                initialValue={settings.logLimit}
                onValueChange={v => settings.logLimit = v}
                onValueRender={v => v === 200 ? "∞" : v}
                onMarkerRender={v => v === 200 ? "∞" : v}
            />
        </>
    );
}
