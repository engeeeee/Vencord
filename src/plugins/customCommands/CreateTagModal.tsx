/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { InlineCode } from "@components/CodeBlock";
import { ExpandableSection } from "@components/ExpandableCard";
import { Flex } from "@components/Flex";
import { Heading } from "@components/Heading";
import { InfoIcon } from "@components/Icons";
import { Margins } from "@components/margins";
import { Paragraph } from "@components/Paragraph";
import { RenderModalProps } from "@vencord/discord-types";
import { Modal, openModal, TextArea, TextInput, useState } from "@webpack/common";

import { parseTagArguments } from ".";
import { addTag, getTag, removeTag, Tag } from "./settings";

export function openCreateTagModal(initialValue: Tag = { name: "", message: "" }) {
    openModal(modalProps => (
        <CreateTagDialog initialValue={initialValue} modalProps={modalProps} />
    ));
}

const EXAMPLE_RESPONSE = "你好，{{user}}！我今天心情{{mood = 很好}}。";

function CreateTagDialog({ initialValue, modalProps }: { initialValue: Tag; modalProps: RenderModalProps; }) {
    const [name, setName] = useState(initialValue.name);
    const [message, setMessage] = useState(initialValue.message.replaceAll("\\n", "\n"));

    const isEdit = Boolean(initialValue.name);

    const detectedArguments = parseTagArguments(message);
    const hasReservedEphemeral = detectedArguments.some(arg => arg.name === "ephemeral");
    const nameAlreadyExists = name !== initialValue.name && getTag(name);

    const notice = hasReservedEphemeral
        ? "参数名「ephemeral」为保留名称，无法使用。"
        : nameAlreadyExists
            ? `已存在同名标签「${name}」，保存后将覆盖。`
            : undefined;

    return (
        <Modal
            {...modalProps}
            title={isEdit ? "编辑标签" : "新建标签"}
            subtitle={isEdit ? "编辑自定义命令。" : "新建标签并将其注册为斜杠命令。"}
            actions={[
                {
                    text: "取消",
                    variant: "secondary",
                    onClick: modalProps.onClose
                },
                {
                    text: isEdit ? "保存" : "创建",
                    variant: "primary",
                    onClick: () => {
                        if (isEdit && initialValue.name !== name) {
                            removeTag(initialValue.name);
                        }

                        const tag = { name, message };
                        addTag(tag);
                        modalProps.onClose();
                    },
                    disabled: !name || !message || hasReservedEphemeral
                }
            ]}
            notice={notice ? { message: notice, type: "critical" } : undefined}
        >
            <Flex flexDirection="column" gap={12}>
                <section>
                    <Heading className={Margins.bottom8}>名称</Heading>
                    <TextInput value={name} onChange={setName} placeholder="greet" />
                </section>

                <section>
                    <Heading className={Margins.bottom8}>回复内容</Heading>
                    <TextArea value={message} onChange={setMessage} placeholder={EXAMPLE_RESPONSE} autosize />
                </section>

                {detectedArguments.length > 0 && (
                    <section>
                        <Heading className={Margins.bottom8}>检测到的参数</Heading>
                        <Paragraph>
                            <ul>
                                {detectedArguments.map(arg => (
                                    <li key={arg.name}>
                                        &mdash; <b>{arg.name}</b>{arg.defaultValue ? `（默认：${arg.defaultValue}）` : ""}
                                    </li>
                                ))}
                            </ul>
                        </Paragraph>
                    </section>
                )}

                <ExpandableSection
                    renderContent={() => (
                        <Flex flexDirection="column" gap={12}>
                            <Paragraph>
                                可在回复中使用双花括号包裹变量，将其用作命令参数。例如 <InlineCode>{"你好，{{user}}"}</InlineCode>.
                            </Paragraph>
                            <Paragraph>
                                使用等号来指定参数的默认值。例如 <InlineCode>{"你好，{{user = 朋友}}"}</InlineCode>.
                            </Paragraph>

                            <section>
                                <Paragraph><b>回复内容示例：</b> <InlineCode>{EXAMPLE_RESPONSE}</InlineCode></Paragraph>
                                <Paragraph><b>用法示例：</b> <InlineCode>{"/greet user:@Clyde"}</InlineCode></Paragraph>
                                <Paragraph><b>输出示例：</b> <InlineCode>{"你好，@Clyde！我今天心情很好。"}</InlineCode></Paragraph>
                            </section>
                        </Flex>
                    )}
                >
                    <Flex alignItems="center" gap={8}>
                        <InfoIcon color="var(--text-muted)" height={16} width={16} />
                        查看参数指南
                    </Flex>
                </ExpandableSection>
            </Flex>
        </Modal>
    );
}
