import { Fieldset, FieldsetLegend } from '@fairgarden/design/forms/fieldset'
import { Radio } from '@fairgarden/design/forms/radio'
import { RadioGroup } from '@fairgarden/design/forms/radio-group'

export function RadioBasic() {
  return (
    <Fieldset>
      <FieldsetLegend>Delivery</FieldsetLegend>
      <RadioGroup defaultValue="post">
        <Radio value="post">Standard post</Radio>
        <Radio value="express">Express post</Radio>
        <Radio value="pickup">Store pickup</Radio>
      </RadioGroup>
    </Fieldset>
  )
}
