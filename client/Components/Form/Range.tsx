import React from 'react';

interface Props {
    value: number; min: number; max: number; step: number;
    slideStop: (event: React.ChangeEvent<HTMLInputElement>) => void;
}
export default function Range({ value, min, max, step, slideStop }: Props) {
    return <input type='range' aria-label='Reaction timeout' value={ value } min={ min } max={ max } step={ step } onChange={ slideStop } />;
}
