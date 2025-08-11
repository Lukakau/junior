export default function Checkbox({ title, label }){
    return (
        <fieldset class="fieldset bg-base-100 border-base-300 rounded-box w-64 border p-4">
            <legend class="fieldset-legend">{title}</legend>
            <label class="label">
                <input type="checkbox" checked="checked" class="checkbox" />
                {label}
            </label>
        </fieldset>
    )
}