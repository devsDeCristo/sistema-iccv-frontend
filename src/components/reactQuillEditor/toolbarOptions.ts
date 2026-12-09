
import { TAMANHOS_DE_FONTE } from "../reactQuill/tamanhosDeFonte"
import { FONTES } from "../reactQuill/fontes"

const formats = [
    [
        {
            className:"ql-font",
            options:FONTES.map((fonte) => fonte.valor)
        },
        {
            className:"ql-size",
            options:TAMANHOS_DE_FONTE
        }
    ],
    [
        {className:"ql-bold"},{className:"ql-italic"},{className:"ql-underline"},{className:"ql-strike"}
    ],
    [
        // botões, e não a paleta do Quill: abrem o `SeletorDeCor`
        {className:"ql-color"},
        {className:"ql-background"}
    ],
    [
        {
            className:"ql-script",
            value:"sub"
        },
        {
            className:"ql-script",
            value:"super"
        }
    ],
    [
        {
            className:"ql-header",
            value:"1"
        },
        {
            className:"ql-header",
            value:"2"
        },
        {
            className:"ql-blockquote"
        },
        {
            className:"ql-code-block"
        }
    ],
    [
        {
            className:"ql-list",
            value:"ordered"
        },
        {
            className:"ql-list",
            value:"bullet"
        },
        {
            className:"ql-indent",
            value:"-1"
        },
        {
            className:"ql-indent",
            value:"+1"
        }
    ],
    [
        {
            className:'ql-direction',
            value:'rtl'
        },
        {
            className:'ql-align',
            options:['right','center','justify']
        }
    ],
    [
        {className:'ql-link'},{className:'ql-image'},{className:'ql-video'},{className:'ql-formula'}
    ],

]

export default formats