inicio {
  reg mask = 00001111 ;
  reg val = 1010 + ( mask << 0010 ) ;
  reg inv = ~ val >> 0001 ;
  se ( inv ) entao {
    val = val + 0001 ;
  }
  enquanto ( mask ) faca {
    mask = mask >> 0001 ;
  }
  mostre ( ~ ( val + inv ) ) ;
} fim
