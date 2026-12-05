'use client';

import React, { useState } from 'react';
import { ActionIcon, Group, Textarea, TextInput } from '@mantine/core';
import { FaCheck, FaTrash } from 'react-icons/fa';
import type { Word, NewAttribute } from '@/types/story';
import classes from './Stories.module.css';

interface NewAttProps {
    editingCurrentWordObj: Word | null;
    setEditingCurrentWordObj: React.Dispatch<React.SetStateAction<Word | null>>;
    deleteAtt: (att: string) => void;
    currentIndex: number;
    newAtt: NewAttribute;
    newAttributes: NewAttribute[];
    setNewAttributes: (attrs: NewAttribute[]) => void;
}

const capitalize = (s: string) => (typeof s === 'string' ? s.charAt(0).toUpperCase() + s.slice(1) : '');

/** One "add an attribute" row in the Edit Word dialog: name it and confirm, then fill in its value. */
function NewAtt({ editingCurrentWordObj, setEditingCurrentWordObj, deleteAtt, currentIndex, newAtt, newAttributes, setNewAttributes }: NewAttProps) {
    const [nameError, setNameError] = useState<string | null>(null);
    const name = newAtt.attributeName;

    const update = (changes: Partial<NewAttribute>) => {
        setNewAttributes(newAttributes.map((att, i) => (i === currentIndex ? { ...att, ...changes } : att)));
    };

    const confirmName = () => {
        const trimmed = name.trim();
        if (trimmed.length === 0) {
            setNameError('Enter a name first');
            return;
        }
        const taken = Object.keys(editingCurrentWordObj ?? {}).some((key) => key.toLowerCase() === trimmed.toLowerCase());
        if (taken) {
            setNameError('This word already has that attribute');
            return;
        }
        setNameError(null);
        update({ attributeName: trimmed, attributeValue: '', confirmed: true });
        setEditingCurrentWordObj((prev) => ({ ...prev, [trimmed]: '' }));
    };

    const remove = () => {
        setNewAttributes(newAttributes.filter((_, i) => i !== currentIndex));
        if (newAtt.confirmed) {
            deleteAtt(name);
        }
    };

    if (!newAtt.confirmed) {
        return (
            <div data-edit-word-row>
                <Group align="flex-start" gap="xs" wrap="nowrap">
                    <TextInput
                        label="Attribute name"
                        placeholder="e.g. notes"
                        className={classes.editField}
                        value={name}
                        error={nameError}
                        autoFocus
                        onChange={(e) => {
                            setNameError(null);
                            update({ attributeName: e.currentTarget.value });
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                confirmName();
                            }
                        }}
                    />
                    <ActionIcon size="xl" variant="light" onClick={confirmName} aria-label="Confirm attribute name" className={classes.editRowAction}>
                        <FaCheck size={16} aria-hidden="true" />
                    </ActionIcon>
                    <ActionIcon size="xl" color="red" variant="subtle" onClick={remove} aria-label="Remove new attribute" className={classes.editRowAction}>
                        <FaTrash size={16} aria-hidden="true" />
                    </ActionIcon>
                </Group>
            </div>
        );
    }

    return (
        <div data-edit-word-row>
            <Group align="flex-end" gap="xs" wrap="nowrap">
                <Textarea
                    label={capitalize(name)}
                    className={classes.editField}
                    autosize
                    minRows={1}
                    autoFocus
                    value={newAtt.attributeValue}
                    onChange={(e) => {
                        const value = e.currentTarget.value;
                        update({ attributeValue: value });
                        setEditingCurrentWordObj((prev) => ({ ...prev, [name]: value }));
                    }}
                />
                <ActionIcon size="xl" color="red" variant="subtle" onClick={remove} aria-label={`Delete ${name}`}>
                    <FaTrash size={16} aria-hidden="true" />
                </ActionIcon>
            </Group>
        </div>
    );
}

export default NewAtt;
