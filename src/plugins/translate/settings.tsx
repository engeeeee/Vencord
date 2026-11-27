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

import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { OptionType } from "@utils/types";

import { openTranslateModal } from "./TranslateModal";

export const settings = definePluginSettings({
    receivedInput: {
        type: OptionType.STRING,
        displayName: "收到的消息的源语言",
        description: "收到的消息原本使用的语言",
        default: "auto",
        hidden: true
    },
    receivedOutput: {
        type: OptionType.STRING,
        displayName: "收到的消息的目标语言",
        description: "将收到的消息翻译成哪种语言",
        default: "en",
        hidden: true
    },
    sentInput: {
        type: OptionType.STRING,
        displayName: "发出消息的源语言",
        description: "你发出的消息原本使用的语言",
        default: "auto",
        hidden: true
    },
    sentOutput: {
        type: OptionType.STRING,
        displayName: "发出消息的目标语言",
        description: "将你发出的消息翻译成哪种语言",
        default: "en",
        hidden: true
    },
    service: {
        type: OptionType.SELECT,
        displayName: "翻译服务",
        description: IS_WEB ? "翻译服务（网页版不可用）" : "翻译服务",
        hidden: IS_WEB,
        options: [
            { label: "Google 翻译", value: "google", default: true },
            { label: "DeepL 免费版（需要 API 密钥）", value: "deepl" },
            { label: "DeepL Pro（需要 API 密钥）", value: "deepl-pro" },
            { label: "Kagi 翻译（需要 API 密钥）", value: "kagi" }
        ] as const,
        onChange: resetLanguageDefaults
    },
    deeplApiKey: {
        type: OptionType.STRING,
        displayName: "DeepL API 密钥",
        description: "你的 DeepL API 密钥（在 deepl.com/your-account 获取）",
        default: ""
    },
    kagiSession: {
        type: OptionType.STRING,
        displayName: "Kagi 会话令牌",
        description: "你的 Kagi 会话令牌（在 kagi.com/settings?p=user_details 获取）",
        default: ""
    },
    autoTranslate: {
        type: OptionType.BOOLEAN,
        displayName: "自动翻译",
        description: "发送前自动翻译你的消息。也可按住 Shift 点击或右键点击翻译按钮来切换",
        default: false
    },
    showAutoTranslateTooltip: {
        type: OptionType.BOOLEAN,
        displayName: "显示自动翻译提示",
        description: "消息自动翻译时，在聊天输入栏的按钮上显示提示",
        default: true
    },
    manageTranslateSettings: {
        type: OptionType.COMPONENT,
        component: () => (
            <Button onClick={openTranslateModal}>
                自定义翻译语言和自动翻译
            </Button>
        )
    }
}, {
    deeplApiKey: {
        hidden() { return this.store.service !== "deepl" && this.store.service !== "deepl-pro"; }
    },
    kagiSession: {
        hidden() { return this.store.service !== "kagi"; }
    }
}).withPrivateSettings<{
    dismissedAutoTranslateAlert?: boolean;
}>();

export function resetLanguageDefaults() {
    if (IS_WEB || settings.store.service === "google" || settings.store.service === "kagi") {
        settings.store.receivedInput = "auto";
        settings.store.receivedOutput = "en";
        settings.store.sentInput = "auto";
        settings.store.sentOutput = "en";
    } else {
        settings.store.receivedInput = "";
        settings.store.receivedOutput = "en-us";
        settings.store.sentInput = "";
        settings.store.sentOutput = "en-us";
    }
}
