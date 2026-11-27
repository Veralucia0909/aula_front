import {createContext, useContext,useState} from "react"
import type {ReactNode} from "react"

interface User{
    email:string
}


interface AuthContextType{
    user:User | null;
    login:(email:string) =>void
    logout:()=>void
}

interface AuthProviderProps{
    children:ReactNode
}

const AuthContext = createContext<AuthContextType | undefined>(
    undefined
)

export const AuthProvider = ({
    children
}:AuthProviderProps)=>{

    //verifica se o localStorage tem a chave email preenchida
    // O valor inicial já vem do localStorage, assim o usuário continua logado ao atualizar a página (F5)
    const [user, setUser] = useState<User | null>(() => {
        const savedEmail = localStorage.getItem("email")
        return savedEmail ? { email: savedEmail } : null
    })

    //função de login registra o valor do email preenchido na validação de entrada na chave "email" no localStorage

    const login = (email:string):void =>{
        localStorage.setItem("email",email)

        setUser({email})
    }

    const logout = ():void =>{
        localStorage.removeItem("email")
        setUser(null)
    }

    return(
        <AuthContext.Provider
            value={{
                user,
                login,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    )

}

export const useAuth = ():AuthContextType =>{
    const context = useContext(AuthContext)

    if(!context){
        throw new Error(
            "useAuth deve ser usado dentro de AuthProvider"
        )
    }

    return context

}