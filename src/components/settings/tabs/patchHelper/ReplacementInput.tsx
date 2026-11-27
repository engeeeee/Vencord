/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Flex } from "@components/Flex";
import { FormSwitch } from "@components/FormSwitch";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { ReplaceFn } from "@utils/types";
import { Parser, TextInput } from "@webpack/common";

const RegexGuide = {
    "\\i": "匹配标识符（变量名、类名等）的正则转义序列",
    "$$": "插入字符 $",
    "$&": "插入完整匹配结果",
    "$`\u200b": "插入匹配结果之前的内容",
    "$'": "插入匹配结果之后的内容",
    "$n": "插入第 n 个捕获组（$1、$2 等）",
    "$self": "插入插件实例",
} as const;

export const isReplacementMethod = (source: string) => /^replace\s*\(/.test(source);

export interface ReplacementDraft {
    value: string | ReplaceFn;
    isFunction: boolean;
    error?: string;
}

interface ReplacementInputProps {
    draft: ReplacementDraft;
    onChange(draft: ReplacementDraft): void;
}

export function ReplacementInput({ draft, onChange }: ReplacementInputProps) {
    const { value, isFunction, error } = draft;

    function edit(text: string, asFunction: boolean) {
        if (!asFunction) {
            onChange({ value: text, isFunction: false });
            return;
        }

        try {
            const expression = isReplacementMethod(text.trimStart()) ? `({${text}}).replace` : `(${text})`;
            const replacement = (0, eval)(expression);
            if (typeof replacement !== "function") {
                throw new Error("替换内容必须是函数");
            }
            onChange({ value: replacement, isFunction: true });
        } catch (error) {
            onChange({
                value: text,
                isFunction: true,
                error: error instanceof Error ? error.message : String(error)
            });
        }
    }

    return (
        <Flex flexDirection="column" gap={8}>
            <Heading>替换内容</Heading>
            <TextInput
                aria-label="替换内容"
                value={value.toString()}
                onChange={text => edit(text, isFunction)}
                error={error}
            />
            <FormSwitch
                value={isFunction}
                onChange={enabled => edit(value.toString(), enabled)}
                title={"将「替换内容」作为函数处理"}
                description="启用后，「替换内容」将作为函数执行"
                hideBorder
            />
            {!isFunction && (
                <details className="vc-patch-helper-disclosure">
                    <summary>替换语法</summary>
                    <Flex flexDirection="column" gap={4}>
                        {Object.entries(RegexGuide).map(([placeholder, desc]) => (
                            <Paragraph key={placeholder}>
                                {Parser.parse("`" + placeholder + "`")}: {desc}
                            </Paragraph>
                        ))}
                    </Flex>
                </details>
            )}
        </Flex>
    );
}
